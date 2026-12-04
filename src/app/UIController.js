/** Зв'язує поля, кнопки й мишу зі сценою та рендерером: на кожну подію змінює сцену й перемальовує її. */
class UIController {
    /** Підписується на події інтерфейсу й малює перший кадр. */
    constructor(scene, renderer) {
        this.scene = scene;
        this.renderer = renderer;
        this.pivotPixels = null;
        this.initialInputValues = [...document.querySelectorAll('.sidebar input')].map(input => ({
            input, value: input.defaultValue, checked: input.defaultChecked
        }));
        this.restoreInitialInputs();
        this.pixelsPerCm = this.getValue('px_per_cm');
        this.scene3dControls = new Scene3DControls(this);
        this.figures = {
            plate: {
                panelId: 'figure_plate',
                centeredView: false,
                createShape: () => new Shape(
                    this.getValue('d_inner'),
                    this.getValue('d_outer'),
                    this.getValue('d_corners'),
                    this.getValue('d_centers')
                )
            },
            cardioid: new CardioidControls(this),
            contour: new ContourControls(this),
            prism: new StarPrismControls(this),
            surface: new SurfaceControls(this),
            fractal: new FractalControls(this)
        };
        this.activeFigure = this.figures[document.getElementById('figure_select').value];
        this.bindEvents();
        this.bindTabs();
        this.bindCanvasDrag();
        this.bindFigureSelect();

        this.showActiveFigurePanel();
        this.resetView();
        this.updateGeometryAndRender();
        this.pivotToCenter();
    }

    /** Перемикає фігуру випадним списком: скидає перетворення й ставить pivot у центр нової фігури. */
    bindFigureSelect() {
        const select = document.getElementById('figure_select');
        select.addEventListener('change', () => {
            this.stopFigure();
            this.activeFigure = this.figures[select.value];
            this.showActiveFigurePanel();
            this.scene.reset();
            this.resetView();
            this.updateGeometryAndRender();
            this.pivotToCenter();
        });
    }

    /** Показує панель параметрів активної фігури й ховає решту. */
    showActiveFigurePanel() {
        document.querySelectorAll('.figure-panel').forEach(panel => {
            panel.classList.toggle('active', panel.id === this.activeFigure.panelId);
        });
        // Двовимірні перетворення ЛР1 до тривимірного тіла не застосовуються
        document.getElementById('transforms_2d').classList.toggle('hidden', Boolean(this.activeFigure.is3D));
        document.querySelectorAll('.panel-3d').forEach(panel => panel.classList.toggle('hidden', !this.activeFigure.is3D));
    }

    /** Ставить початок осей туди, де зручно дивитися на активну фігуру. */
    resetView() {
        this.renderer.pan = this.activeFigure.centeredView ? this.renderer.centeredPan() : { x: 0, y: 0 };
    }

    /** Зупиняє те, що активна фігура робить сама. */
    stopFigure() {
        if (this.activeFigure.stop) this.activeFigure.stop();
    }

    /** Повертає всім полям панелі значення з HTML. */
    restoreInitialInputs() {
        this.initialInputValues.forEach(field => {
            field.input.value = field.value;
            field.input.checked = field.checked;
        });
    }

    /** Читає число з поля; порожнє або некоректне поле дає 0. */
    getValue(id) {
        return parseFloat(document.getElementById(id).value) || 0;
    }

    /** Записує значення в поле. */
    setValue(id, value) {
        document.getElementById(id).value = value;
    }

    /** Записує pivot у поля з округленням до 0.1 мм. */
    setPivotInputs(x, y) {
        this.setValue('t_px', Math.round(x * 10) / 10);
        this.setValue('t_py', Math.round(y * 10) / 10);
    }

    /** Перемикає вкладки перетворень. */
    bindTabs() {
        const buttons = document.querySelectorAll('.tab-btn');
        const panels = document.querySelectorAll('.tab-panel');
        buttons.forEach(button => {
            button.addEventListener('click', () => {
                buttons.forEach(otherButton => otherButton.classList.toggle('active', otherButton === button));
                panels.forEach(panel => panel.classList.toggle('active', panel.id === button.dataset.tab));
            });
        });
    }

    /**
     * Перетягування мишею: біля pivot переносить pivot, на точці фігури - точку (якщо фігура це вміє:
     * методи isOverPoint, grabPoint, dragPoint), деінде зсуває перегляд.
     */
    bindCanvasDrag() {
        const canvas = this.renderer.canvas;
        let mode = null; // 'pivot' | 'figure' | 'pan' | null
        let lastPoint = null;

        const pixelPoint = (event) => this.renderer.screenToWorld(event.clientX, event.clientY);
        const isOverFigurePoint = (event) => Boolean(this.activeFigure.isOverPoint && this.activeFigure.isOverPoint(pixelPoint(event)));
        const grabFigurePoint = (event) => Boolean(this.activeFigure.grabPoint && this.activeFigure.grabPoint(pixelPoint(event)));

        const isOverPivot = (event) => {
            if (this.activeFigure.is3D || !this.pivotPixels || !document.getElementById('show_pivot').checked) return false;
            const canvasPoint = this.renderer.clientToCanvas(event.clientX, event.clientY);
            const screenPoint = this.renderer.toScreen(this.pivotPixels);
            return Math.hypot(canvasPoint.x - screenPoint.x, canvasPoint.y - screenPoint.y) <= 12;
        };

        const movePivot = (event) => {
            const pixelPoint = this.renderer.screenToWorld(event.clientX, event.clientY);
            const scenePoint = this.scene.pixelsToScene(pixelPoint.x, pixelPoint.y);
            if (scenePoint === null) return;
            this.setPivotInputs(scenePoint.x, scenePoint.y);
            this.updatePivotAndRender();
        };

        canvas.addEventListener('pointerdown', (event) => {
            if (isOverPivot(event)) {
                mode = 'pivot';
            } else {
                mode = grabFigurePoint(event) ? 'figure' : 'pan';
            }
            lastPoint = this.renderer.clientToCanvas(event.clientX, event.clientY);
            canvas.setPointerCapture(event.pointerId);
            canvas.style.cursor = 'grabbing';
        });
        canvas.addEventListener('pointermove', (event) => {
            if (!mode) {
                canvas.style.cursor = isOverPivot(event) || isOverFigurePoint(event) ? 'grab' : 'default';
                return;
            }
            if (mode === 'pivot') {
                movePivot(event);
                return;
            }
            if (mode === 'figure') {
                this.activeFigure.dragPoint(pixelPoint(event));
                return;
            }

            const canvasPoint = this.renderer.clientToCanvas(event.clientX, event.clientY);
            this.renderer.panBy(canvasPoint.x - lastPoint.x, canvasPoint.y - lastPoint.y);
            lastPoint = canvasPoint;
            this.render();
        });
        const release = (event) => {
            mode = null;
            canvas.style.cursor = isOverPivot(event) || isOverFigurePoint(event) ? 'grab' : 'default';
        };
        canvas.addEventListener('pointerup', release);
        canvas.addEventListener('pointercancel', release);
        canvas.addEventListener('dblclick', (event) => {
            if (this.activeFigure.toggleSmoothAt) this.activeFigure.toggleSmoothAt(pixelPoint(event));
        });
    }

    /** Ставить pivot у центр деталі з урахуванням її евклідових переміщень. */
    pivotToCenter() {
        if (this.activeFigure.is3D) {
            this.render();
            return;
        }
        const center = this.scene.getShapeCenter();
        this.setPivotInputs(center.x, center.y);
        this.updatePivotAndRender();
    }

    /** Повертає поля, перетворення й перегляд до початкових; вибрана вкладка лишається. */
    resetAll() {
        this.restoreInitialInputs();
        this.stopFigure();
        Object.values(this.figures).forEach(figure => {
            if (figure.reset) figure.reset();
        });
        this.scene.reset();
        this.resetView();
        this.pixelsPerCm = this.getValue('px_per_cm');
        this.updateGeometryAndRender();
        this.pivotToCenter();
    }

    bindEvents() {
        const geometryInputs = ['d_inner', 'd_outer', 'd_corners', 'd_centers', 'px_per_cm'];
        geometryInputs.forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.updateGeometryAndRender());
        });
        ['t_px', 't_py', 'show_pivot'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.updatePivotAndRender());
        });

        document.getElementById('btn_default_figure').addEventListener('click', () => {
            const defaults = Shape.DEFAULTS;
            this.setValue('d_inner', defaults.centralHoleDiameter);
            this.setValue('d_outer', defaults.smallHoleDiameter);
            this.setValue('d_corners', defaults.lobeDiameter);
            this.setValue('d_centers', defaults.holeCircleDiameter);
            this.updateGeometryAndRender();
            this.setPivotInputs(this.scene.shape.center.x, this.scene.shape.center.y);
            this.updatePivotAndRender();
        });

        document.getElementById('btn_apply_euclid').addEventListener('click', () => {
            const dx = this.getValue('t_dx');
            const dy = this.getValue('t_dy');
            const angle = this.getValue('t_angle');
            const px = this.getValue('t_px');
            const py = this.getValue('t_py');

            const translationMatrix = Transformations.translation(dx, dy);
            const rotationMatrix = Transformations.rotation(px, py, angle);

            this.scene.accumulateEuclid(Matrix.multiply(rotationMatrix, translationMatrix));
            this.render();
        });

        document.getElementById('btn_apply_scale').addEventListener('click', () => {
            this.scene.accumulateEuclid(Transformations.scalingAbout(
                this.getValue('t_px'), this.getValue('t_py'),
                this.getValue('s_x'), this.getValue('s_y')
            ));
            this.render();
        });

        document.getElementById('btn_apply_symmetry').addEventListener('click', () => {
            this.scene.accumulateEuclid(
                Transformations.symmetry(this.getValue('t_px'), this.getValue('t_py'))
            );
            this.render();
        });

        document.getElementById('btn_apply_affine').addEventListener('click', () => {
            const pixelsPerCm = this.scene.grid.pixelsPerCm;
            this.scene.setAffine(Transformations.affine(
                this.getValue('a_xx') / pixelsPerCm, this.getValue('a_xy') / pixelsPerCm,
                this.getValue('a_yx') / pixelsPerCm, this.getValue('a_yy') / pixelsPerCm,
                this.getValue('a_ox'), this.getValue('a_oy')
            ));
            this.render();
        });

        document.getElementById('btn_apply_proj').addEventListener('click', () => {
            const projectiveMatrix = Transformations.projective(
                this.getValue('p_xx'), this.getValue('p_xy'),
                this.getValue('p_yx'), this.getValue('p_yy'),
                this.getValue('p_ox'), this.getValue('p_oy'),
                this.getValue('p_wx'), this.getValue('p_wy'), this.getValue('p_w0')
            );
            this.scene.setProjective(Transformations.inPixelSpace(projectiveMatrix, this.scene.pixelsPerUnit()));
            this.render();
        });

        document.getElementById('btn_pivot_center').addEventListener('click', () => this.pivotToCenter());

        document.getElementById('btn_reset').addEventListener('click', () => this.resetAll());
    }

    syncAffineDefaults(oldPixelsPerCm, newPixelsPerCm) {
        const isIdentity = this.getValue('a_xx') === oldPixelsPerCm && this.getValue('a_yy') === oldPixelsPerCm
            && this.getValue('a_xy') === 0 && this.getValue('a_yx') === 0;
        if (!isIdentity) return;

        this.setValue('a_xx', newPixelsPerCm);
        this.setValue('a_yy', newPixelsPerCm);
    }

    updatePivotAndRender() {
        this.scene.setPivot(
            this.getValue('t_px'),
            this.getValue('t_py'),
            document.getElementById('show_pivot').checked
        );
        this.render();
    }

    /** Перебудовує лише фігуру й перемальовує; сітку не чіпає. */
    updateShapeAndRender() {
        if (this.activeFigure.is3D) {
            this.render();
            return;
        }
        this.scene.setShape(this.activeFigure.createShape());
        this.render();
    }

    /** Перебудовує фігуру й сітку з полів і перемальовує; перетворення не скидає. */
    updateGeometryAndRender() {
        if (!this.activeFigure.is3D) this.scene.setShape(this.activeFigure.createShape());
        this.scene.updateGrid(this.getValue('px_per_cm'));
        // Беремо щільність із сітки, бо вона піднімає занадто мале значення до мінімуму
        const newPixelsPerCm = this.scene.grid.pixelsPerCm;
        this.syncAffineDefaults(this.pixelsPerCm, newPixelsPerCm);
        this.pixelsPerCm = newPixelsPerCm;
        this.updatePivotAndRender();
    }

    /** Малює поточний стан сцени. */
    render() {
        const renderData = this.activeFigure.is3D
            ? this.activeFigure.getRenderData(this.scene.pixelsPerUnit())
            : this.scene.getRenderData();
        this.pivotPixels = renderData.pivot;
        this.renderer.draw(renderData);
    }
}
