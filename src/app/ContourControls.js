/**
 * Панель контуру: характеристичний багатокутник, вибір і перетягування точок, ваги, анімація яхта - риба (ЛР3),
 * гладкість 1-го порядку у вузлах і точки зламу (ЛР4).
 */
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
        this.smoothNodes = ContourControls.detectSmoothNodes(this.yacht);
        this.selected = null;
        this.controller.setValue('k_morph', 0);
        this.showSelectedPoint();
    }

    /** Гладкими на старті вважаються вузли, де контур уже гладкий; кути парусів і корпусу стають точками зламу. */
    static detectSmoothNodes(strokes) {
        const smooth = new Set();
        strokes.forEach((stroke, strokeIndex) => CurveContour.nodesOf(stroke).forEach(node => {
            if (CurveContour.isSmoothNode(stroke, node)) smooth.add(CurveContour.nodeKey(strokeIndex, node.index));
        }));
        return smooth;
    }

    /** Вузол у вибраній точці або null, якщо вибрано реперну чи кінцеву точку. */
    selectedNode() {
        if (this.selected === null) return null;
        const stroke = this.yacht[this.selected.stroke];
        return CurveContour.nodesOf(stroke).find(node => node.index === this.selected.index) || null;
    }

    /** Чи гладкий вузол index лінії strokeIndex. */
    isSmooth(strokeIndex, index) {
        return this.smoothNodes.has(CurveContour.nodeKey(strokeIndex, index));
    }

    /**
     * Переносить вибрану точку в (x; y) з урахуванням гладкості:
     * вузол тягне за собою обидві сусідні реперні точки, а реперна точка біля гладкого вузла повертає протилежну.
     */
    moveSelectedPoint(x, y) {
        const stroke = this.yacht[this.selected.stroke];
        const point = this.selectedPoint();
        const node = this.selectedNode();
        if (node !== null) {
            const dx = x - point.x;
            const dy = y - point.y;
            [node.previous, node.next].forEach(index => {
                stroke.points[index].x += dx;
                stroke.points[index].y += dy;
            });
        }
        point.x = x;
        point.y = y;
        if (node !== null) return;

        const neighbour = CurveContour.nodeBeside(stroke, this.selected.index);
        if (neighbour !== null && this.isSmooth(this.selected.stroke, neighbour.index)) {
            CurveContour.alignOpposite(stroke, neighbour, this.selected.index);
        }
    }

    /** Робить вибраний вузол гладким або точкою зламу; при вмиканні гладкості наступна реперна точка стає на одну пряму з попередньою. */
    setSelectedSmooth(smooth) {
        const node = this.selectedNode();
        if (node === null) return;
        const key = CurveContour.nodeKey(this.selected.stroke, node.index);
        if (!smooth) {
            this.smoothNodes.delete(key);
            return;
        }
        this.smoothNodes.add(key);
        CurveContour.alignOpposite(this.yacht[this.selected.stroke], node, node.previous);
    }

    /** Подвійний клік по вузлу перемикає гладкість; повертає true, якщо під курсором був вузол. */
    toggleSmoothAt(pixelPoint) {
        const found = this.findPoint(pixelPoint);
        if (found === null) return false;
        this.selected = found;
        const node = this.selectedNode();
        if (node === null) return false;

        this.setSelectedSmooth(!this.isSmooth(found.stroke, node.index));
        this.showSelectedPoint();
        this.controller.updateShapeAndRender();
        return true;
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
            fraction === 0 ? this.selected : null,
            fraction === 0 ? this.smoothNodes : null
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

        ['k_point_x', 'k_point_y'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => {
                if (this.selected === null) return;
                this.moveSelectedPoint(this.controller.getValue('k_point_x'), this.controller.getValue('k_point_y'));
                this.controller.updateShapeAndRender();
            });
        });
        document.getElementById('k_weight').addEventListener('input', () => {
            if (this.selected === null) return;
            this.selectedPoint().weight = this.controller.getValue('k_weight');
            this.controller.updateShapeAndRender();
        });
        document.getElementById('k_smooth').addEventListener('input', () => {
            this.setSelectedSmooth(document.getElementById('k_smooth').checked);
            this.showSelectedPoint();
            this.controller.updateShapeAndRender();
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

    /** Тип вибраної точки для підпису: реперна, кінцева, гладкий вузол чи точка зламу. */
    selectedPointKind() {
        const node = this.selectedNode();
        if (node !== null) return this.isSmooth(this.selected.stroke, node.index) ? 'вузлова точка' : 'точка зламу';
        return this.selected.index % 3 === 0 ? 'кінцева точка' : 'реперна точка';
    }

    /** Показує координати й вагу вибраної точки; поля вимкнені, коли змінювати нічого. */
    showSelectedPoint() {
        const hasPoint = this.selected !== null && this.morphFraction() === 0;
        ['k_point_x', 'k_point_y', 'k_weight'].forEach(id => {
            document.getElementById(id).disabled = !hasPoint;
        });
        const smoothBox = document.getElementById('k_smooth');
        const node = hasPoint ? this.selectedNode() : null;
        smoothBox.disabled = node === null;
        smoothBox.checked = node !== null && this.isSmooth(this.selected.stroke, node.index);
        if (!hasPoint) {
            document.getElementById('k_point_title').textContent =
                this.morphFraction() === 0 ? 'Точку не вибрано' : 'Редагування лише при 0%';
            return;
        }

        const point = this.selectedPoint();
        document.getElementById('k_point_title').textContent =
            `Лінія ${this.selected.stroke + 1}, точка ${this.selected.index + 1}: ${this.selectedPointKind()}`;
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

        this.moveSelectedPoint(figurePoint.x, figurePoint.y);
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
