/**
 * Панель зірчастої призми (ЛР5): параметри тіла й анімація висоти разом зі зміною положення.
 * Зсув, обертання й проекція - у спільних панелях Scene3DControls.
 */
class StarPrismControls {
    constructor(controller) {
        this.controller = controller;
        this.panelId = 'figure_prism';
        this.centeredView = true;
        this.is3D = true;
        this.scene = new Scene3D();
        this.animationFrame = null;
        this.animationDirection = 1;
        this.bindEvents();
    }

    /** Будує тіло з полів панелі. */
    updateBody() {
        const value = id => this.controller.getValue(id);
        this.scene.setBody(new StarPrism(value('z_rays'), value('z_outer'), value('z_inner'), value('z_height'), value('z_scale')));
    }

    /** Дані для малювання; UIController викликає це замість двовимірної сцени. */
    getRenderData(pixelsPerUnit) {
        this.updateBody();
        this.scene.setProjection(this.controller.scene3dControls.projectionMatrix());
        return this.scene.getRenderData(pixelsPerUnit, document.getElementById('show_pivot').checked);
    }

    /** Повертає тіло в початкове положення. */
    reset() {
        this.stop();
        this.scene.resetPosition();
    }

    bindEvents() {
        const redraw = () => this.controller.render();
        ['z_rays', 'z_outer', 'z_inner', 'z_height', 'z_scale'].forEach(id => {
            document.getElementById(id).addEventListener('input', redraw);
        });

        document.getElementById('btn_star_defaults').addEventListener('click', () => {
            const defaults = StarPrism.DEFAULTS;
            this.controller.setValue('z_rays', defaults.rays);
            this.controller.setValue('z_outer', defaults.outerRadius);
            this.controller.setValue('z_inner', defaults.innerRadius);
            this.controller.setValue('z_height', defaults.height);
            this.controller.setValue('z_scale', defaults.scale);
            redraw();
        });

        document.getElementById('btn_star_animate').addEventListener('click', () => {
            if (this.animationFrame === null) {
                this.startAnimation();
                return;
            }
            this.stop();
        });
    }

    /**
     * Кожен кадр висота змінюється на крок між мінімумом і максимумом, а тіло зсувається й обертається на задані оффсети.
     * На межах висоти напрям змінюється, і зсув теж іде назад, тож тіло не відлітає зі сцени.
     */
    startAnimation() {
        document.getElementById('btn_star_animate').textContent = 'Стоп';
        const value = id => this.controller.getValue(id);
        const nextFrame = () => {
            const minimum = Math.min(value('z_h_min'), value('z_h_max'));
            const maximum = Math.max(value('z_h_min'), value('z_h_max'));
            let height = value('z_height') + this.animationDirection * value('z_h_step');
            if (height >= maximum) {
                height = maximum;
                this.animationDirection = -1;
            }
            if (height <= minimum) {
                height = minimum;
                this.animationDirection = 1;
            }
            this.controller.setValue('z_height', Math.round(height * 100) / 100);
            this.updateBody();

            const direction = this.animationDirection;
            this.scene.move(
                direction * value('z_anim_dx'), direction * value('z_anim_dy'), direction * value('z_anim_dz'),
                value('z_anim_ax'), value('z_anim_ay'), value('z_anim_az')
            );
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
        document.getElementById('btn_star_animate').textContent = 'Анімація';
    }
}
