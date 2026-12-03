/**
 * Панель поверхні (ЛР6): параметри рівняння, нанесення контуру яхти з ЛР3 у UV-координатах,
 * зсув і обертання контуру навколо його pivot відносно UV-сітки, анімація коефіцієнта k.
 */
class SurfaceControls {
    // Формула (6.16) матеріалів до ЛР6: u = x (π/6) / 10 рад, тобто 3° на одиницю контуру
    static DEGREES_PER_UNIT = 3;

    constructor(controller) {
        this.controller = controller;
        this.panelId = 'figure_surface';
        this.centeredView = true;
        this.is3D = true;
        this.scene = new Scene3D();
        this.animationFrame = null;
        this.animationDirection = 1;
        // Ламані яхти з ЛР3 у мм і центр її габаритів - pivot контуру
        const yacht = new CurveContour(ContourShapes.yacht());
        this.contourPaths = yacht.paths;
        this.contourCenter = yacht.center;
        this.bindEvents();
    }

    /**
     * Переводить точку контуру (мм) в UV-координати (градуси): поворот навколо центру контуру на кут angle,
     * масштаб scale, перерахунок за (6.16) і зсув на (deltaU, deltaV).
     */
    toUV(point, deltaU, deltaV, angleDegrees, scale) {
        const radians = angleDegrees * (Math.PI / 180);
        const x = point.x - this.contourCenter.x;
        const y = point.y - this.contourCenter.y;
        const rotatedX = x * Math.cos(radians) - y * Math.sin(radians);
        const rotatedY = x * Math.sin(radians) + y * Math.cos(radians);
        const v = deltaV + rotatedY * scale * SurfaceControls.DEGREES_PER_UNIT;
        return {
            u: deltaU + rotatedX * scale * SurfaceControls.DEGREES_PER_UNIT,
            // За полюсом широта не визначена, тож контур притискаємо до полюса
            v: Math.max(-90, Math.min(90, v))
        };
    }

    /** Будує поверхню з контуром з полів панелі. */
    updateBody() {
        const value = id => this.controller.getValue(id);
        const showContour = document.getElementById('f_show_contour').checked;
        const deltaU = value('f_du');
        const deltaV = value('f_dv');
        const angle = value('f_angle');
        const scale = value('f_scale');
        const contour = showContour
            ? this.contourPaths.map(path => path.map(point => this.toUV(point, deltaU, deltaV, angle, scale)))
            : [];
        this.scene.setBody(new HalfEllipsoidSurface(
            value('f_radius'), value('f_stretch'), value('f_mesh'),
            contour, showContour ? { u: deltaU, v: deltaV } : null
        ));
    }

    /** Дані для малювання; UIController викликає це замість двовимірної сцени. */
    getRenderData(pixelsPerUnit) {
        this.updateBody();
        this.scene.setProjection(this.controller.scene3dControls.projectionMatrix());
        return this.scene.getRenderData(pixelsPerUnit, document.getElementById('show_pivot').checked);
    }

    /** Повертає поверхню в початкове положення. */
    reset() {
        this.stop();
        this.scene.resetPosition();
    }

    bindEvents() {
        const redraw = () => this.controller.render();
        ['f_radius', 'f_stretch', 'f_mesh', 'f_show_contour', 'f_du', 'f_dv', 'f_angle', 'f_scale'].forEach(id => {
            document.getElementById(id).addEventListener('input', redraw);
        });

        document.getElementById('btn_surface_defaults').addEventListener('click', () => {
            const defaults = HalfEllipsoidSurface.DEFAULTS;
            this.controller.setValue('f_radius', defaults.radius);
            this.controller.setValue('f_stretch', defaults.stretch);
            this.controller.setValue('f_mesh', defaults.meshStep);
            redraw();
        });

        document.getElementById('btn_surface_animate').addEventListener('click', () => {
            if (this.animationFrame === null) {
                this.startAnimation();
                return;
            }
            this.stop();
        });
    }

    /** Кожен кадр коефіцієнт k змінюється на крок і ходить туди-назад між мінімумом і максимумом; контур лишається на поверхні. */
    startAnimation() {
        document.getElementById('btn_surface_animate').textContent = 'Стоп';
        const value = id => this.controller.getValue(id);
        const nextFrame = () => {
            const minimum = Math.min(value('f_k_min'), value('f_k_max'));
            const maximum = Math.max(value('f_k_min'), value('f_k_max'));
            let stretch = value('f_stretch') + this.animationDirection * value('f_k_step');
            if (stretch >= maximum) {
                stretch = maximum;
                this.animationDirection = -1;
            }
            if (stretch <= minimum) {
                stretch = minimum;
                this.animationDirection = 1;
            }
            this.controller.setValue('f_stretch', Math.round(stretch * 1000) / 1000);
            this.controller.render();
            this.animationFrame = requestAnimationFrame(nextFrame);
        };
        this.animationFrame = requestAnimationFrame(nextFrame);
    }

    /** Зупиняє анімацію. */
    stop() {
        if (this.animationFrame === null) return;
        cancelAnimationFrame(this.animationFrame);
        this.animationFrame = null;
        document.getElementById('btn_surface_animate').textContent = 'Анімація';
    }
}
