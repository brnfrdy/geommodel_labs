/** Панель контуру (ЛР3): характеристичний багатокутник, вибір і перетягування точок, ваги, анімація яхта - риба. */
class ContourControls {
    static PICK_RADIUS_PIXELS = 8;
    static ANIMATION_STEP = 0.01;

    /** Підписується на поля панелі; controller - UIController, через який сцена перемальовується. */
    constructor(controller) {
        this.controller = controller;
        this.panelId = 'figure_contour';
        this.centeredView = false;
        this.animationFrame = null;
        this.reset();
        this.bindEvents();
    }

    /** Повертає яхту за замовчуванням і знімає вибір точки. */
    reset() {
        this.stop();
        this.yacht = ContourShapes.yacht();
        this.fish = ContourShapes.fish();
        this.selected = null;
        this.controller.setValue('k_morph', 0);
        this.showSelectedPoint();
    }

    /** Частка переходу яхта - риба від 0 до 1. */
    morphFraction() {
        return this.controller.getValue('k_morph') / 100;
    }

    /** Точки можна змінювати лише на самій яхті, бо проміжний контур рахується з яхти й риби, і лише коли їх видно. */
    isEditable() {
        return this.morphFraction() === 0 && document.getElementById('k_show_points').checked;
    }

    /** Будує контур для поточного стану панелі. */
    createShape() {
        const fraction = this.morphFraction();
        const strokes = fraction === 0 ? this.yacht : CurveContour.interpolate(this.yacht, this.fish, fraction);
        document.getElementById('k_morph_value').textContent = `${Math.round(fraction * 100)}%`;
        return new CurveContour(
            strokes,
            document.getElementById('k_show_polygon').checked,
            document.getElementById('k_show_points').checked,
            fraction === 0 ? this.selected : null
        );
    }

    /** Підписує поля й кнопки панелі на події. */
    bindEvents() {
        ['k_show_polygon', 'k_show_points'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.controller.updateShapeAndRender());
        });
        document.getElementById('k_morph').addEventListener('input', () => {
            this.showSelectedPoint();
            this.updateAnimateButton();
            this.controller.updateShapeAndRender();
        });

        [['k_point_x', 'x'], ['k_point_y', 'y'], ['k_weight', 'weight']].forEach(([id, property]) => {
            document.getElementById(id).addEventListener('input', () => {
                if (this.selected === null) return;
                this.selectedPoint()[property] = this.controller.getValue(id);
                this.controller.updateShapeAndRender();
            });
        });

        document.getElementById('btn_contour_defaults').addEventListener('click', () => {
            this.reset();
            this.controller.updateShapeAndRender();
        });

        document.getElementById('btn_contour_animate').addEventListener('click', () => {
            if (this.animationFrame === null) {
                this.startAnimation();
                return;
            }
            this.stop();
        });
    }

    /** Реперна точка яхти, вибрана користувачем. */
    selectedPoint() {
        return this.yacht[this.selected.stroke].points[this.selected.index];
    }

    /** Показує координати й вагу вибраної точки; поля вимкнені, коли змінювати нічого. */
    showSelectedPoint() {
        const hasPoint = this.selected !== null && this.morphFraction() === 0;
        ['k_point_x', 'k_point_y', 'k_weight'].forEach(id => {
            document.getElementById(id).disabled = !hasPoint;
        });
        if (!hasPoint) {
            document.getElementById('k_point_title').textContent =
                this.morphFraction() === 0 ? 'Точку не вибрано' : 'Редагування лише при 0%';
            return;
        }

        const point = this.selectedPoint();
        document.getElementById('k_point_title').textContent = `Лінія ${this.selected.stroke + 1}, точка ${this.selected.index + 1}`;
        this.controller.setValue('k_point_x', Math.round(point.x * 10) / 10);
        this.controller.setValue('k_point_y', Math.round(point.y * 10) / 10);
        this.controller.setValue('k_weight', Math.round(point.weight * 1000) / 1000);
    }

    /**
     * Найближча до курсора реперна точка яхти в межах PICK_RADIUS_PIXELS.
     * @param pixelPoint пікселі відносно початку осей
     * @returns {{stroke: number, index: number} | null}
     */
    findPoint(pixelPoint) {
        if (!this.isEditable()) return null;

        let nearest = null;
        let nearestDistance = ContourControls.PICK_RADIUS_PIXELS;
        this.yacht.forEach((stroke, strokeIndex) => stroke.points.forEach((point, index) => {
            const pixels = this.controller.scene.figureToPixels(point.x, point.y);
            if (pixels === null) return;
            const distance = Math.hypot(pixels.x - pixelPoint.x, pixels.y - pixelPoint.y);
            if (distance > nearestDistance) return;
            nearest = { stroke: strokeIndex, index };
            nearestDistance = distance;
        }));
        return nearest;
    }

    /** Чи є під курсором точка, яку можна взяти. */
    isOverPoint(pixelPoint) {
        return this.findPoint(pixelPoint) !== null;
    }

    /** Вибирає точку під курсором для перетягування; false, якщо точки там немає. */
    grabPoint(pixelPoint) {
        const found = this.findPoint(pixelPoint);
        if (found === null) return false;

        this.selected = found;
        this.showSelectedPoint();
        this.controller.updateShapeAndRender();
        return true;
    }

    /** Переносить вибрану точку під курсор. */
    dragPoint(pixelPoint) {
        if (this.selected === null) return;
        const figurePoint = this.controller.scene.pixelsToFigure(pixelPoint.x, pixelPoint.y);
        if (figurePoint === null) return;

        const point = this.selectedPoint();
        point.x = figurePoint.x;
        point.y = figurePoint.y;
        this.showSelectedPoint();
        this.controller.updateShapeAndRender();
    }

    /** Анімація: частка переходу плавно йде до риби, а якщо вже риба - назад до яхти. */
    startAnimation() {
        const direction = this.morphFraction() < 1 ? 1 : -1;
        const button = document.getElementById('btn_contour_animate');
        button.textContent = 'Стоп';
        const nextFrame = () => {
            const fraction = Math.min(1, Math.max(0, this.morphFraction() + direction * ContourControls.ANIMATION_STEP));
            this.controller.setValue('k_morph', Math.round(fraction * 100));
            this.showSelectedPoint();
            this.controller.updateShapeAndRender();
            if (fraction === 0 || fraction === 1) {
                this.stop();
                return;
            }
            this.animationFrame = requestAnimationFrame(nextFrame);
        };
        this.animationFrame = requestAnimationFrame(nextFrame);
    }

    /** Зупиняє анімацію, якщо вона йде. */
    stop() {
        if (this.animationFrame !== null) cancelAnimationFrame(this.animationFrame);
        this.animationFrame = null;
        this.updateAnimateButton();
    }

    /** Підпис кнопки показує, куди піде анімація з поточного стану. */
    updateAnimateButton() {
        if (this.animationFrame !== null) return;
        document.getElementById('btn_contour_animate').textContent =
            this.morphFraction() < 1 ? 'Анімація' : 'Анімація назад';
    }
}
