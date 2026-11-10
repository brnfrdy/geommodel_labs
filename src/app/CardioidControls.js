/** Панель кардіоїди (ЛР2): параметр a, точка для дотичної й нормалі, анімація та розрахунки. */
class CardioidControls {
    static ANIMATION_MIN_RADIUS = 10;
    static ANIMATION_MAX_RADIUS = 30;
    static ANIMATION_STEP = 0.2;

    /** Підписується на поля панелі; controller - UIController, через який сцена перемальовується. */
    constructor(controller) {
        this.controller = controller;
        this.panelId = 'figure_cardioid';
        // Крива лежить навколо полюса, тож початок осей ставимо в центр canvas
        this.centeredView = true;
        this.animationFrame = null;
        this.animationDirection = 1;
        this.bindEvents();
    }

    /** Будує кардіоїду з полів панелі й показує розрахунки для неї. */
    createShape() {
        const cardioid = new Cardioid(
            this.controller.getValue('c_radius'),
            this.controller.getValue('c_point_angle'),
            document.getElementById('c_show_tangent').checked,
            document.getElementById('c_show_normal').checked
        );
        this.showCalculations(cardioid);
        return cardioid;
    }

    /** Підписує поля й кнопки панелі на події. */
    bindEvents() {
        ['c_radius', 'c_point_angle', 'c_show_tangent', 'c_show_normal'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.controller.updateShapeAndRender());
        });

        document.getElementById('btn_cardioid_defaults').addEventListener('click', () => {
            this.controller.setValue('c_radius', Cardioid.DEFAULTS.radius);
            this.controller.setValue('c_point_angle', Cardioid.DEFAULTS.pointAngleDegrees);
            this.controller.updateShapeAndRender();
        });

        document.getElementById('btn_cardioid_animate').addEventListener('click', () => {
            if (this.animationFrame === null) {
                this.startAnimation();
                return;
            }
            this.stop();
        });
    }

    /** Запускає анімацію: параметр a ходить туди-назад між межами. */
    startAnimation() {
        document.getElementById('btn_cardioid_animate').textContent = 'Зупинити анімацію';
        const nextFrame = () => {
            let radius = this.controller.getValue('c_radius') + this.animationDirection * CardioidControls.ANIMATION_STEP;
            if (radius >= CardioidControls.ANIMATION_MAX_RADIUS) {
                radius = CardioidControls.ANIMATION_MAX_RADIUS;
                this.animationDirection = -1;
            }
            if (radius <= CardioidControls.ANIMATION_MIN_RADIUS) {
                radius = CardioidControls.ANIMATION_MIN_RADIUS;
                this.animationDirection = 1;
            }
            this.controller.setValue('c_radius', Math.round(radius * 10) / 10);
            this.controller.updateShapeAndRender();
            this.animationFrame = requestAnimationFrame(nextFrame);
        };
        this.animationFrame = requestAnimationFrame(nextFrame);
    }

    /** Зупиняє анімацію, якщо вона йде. */
    stop() {
        if (this.animationFrame === null) return;

        cancelAnimationFrame(this.animationFrame);
        this.animationFrame = null;
        document.getElementById('btn_cardioid_animate').textContent = 'Анімація';
    }

    /** Виводить розрахунки кривої; поруч із чисельними значеннями - точні формули для перевірки. */
    showCalculations(cardioid) {
        const radius = cardioid.radius;
        const angle = cardioid.pointAngle;
        const point = cardioid.pointAt(angle);
        const slope = cardioid.tangentSlope(angle);
        const curvatureRadius = cardioid.curvatureRadius(angle);
        const inflectionPoints = cardioid.findInflectionPoints();
        // + 0 прибирає "-0.00", коли значення - дуже мале від'ємне число
        const format = value => (Number.isFinite(value) ? (Math.round(value * 100) / 100 + 0).toFixed(2) : 'нескінченність');

        document.getElementById('c_angle_value').textContent = this.controller.getValue('c_point_angle');
        document.getElementById('c_point').textContent = `(${format(point.x)}; ${format(point.y)})`;
        document.getElementById('c_slope').textContent = format(slope);
        document.getElementById('c_arc_length').textContent = `${format(cardioid.arcLength())} (16a = ${format(16 * radius)})`;
        document.getElementById('c_area').textContent = `${format(cardioid.area())} (6πa² = ${format(6 * Math.PI * radius ** 2)})`;
        document.getElementById('c_curvature').textContent =
            `${format(curvatureRadius)} (8a/3·|sin(φ/2)| = ${format(8 * radius / 3 * Math.abs(Math.sin(angle / 2)))})`;
        document.getElementById('c_inflection').textContent =
            inflectionPoints.length === 0 ? 'немає' : inflectionPoints.map(degrees => `${degrees}°`).join(', ');
        document.getElementById('c_asymptotes').textContent = cardioid.getAsymptotes().length === 0 ? 'немає' : '';
    }
}
