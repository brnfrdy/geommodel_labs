/** Панель фрактала (ЛР7): аксіома, правила, кут, кількість ітерацій і ширина кривої; результати побудови. */
class FractalControls {
    // Рядок показуємо повністю, лише поки він короткий
    static MAX_SHOWN_LENGTH = 200;

    constructor(controller) {
        this.controller = controller;
        this.panelId = 'figure_fractal';
        this.centeredView = true;
        this.bindEvents();
    }

    /** Будує фрактал з полів панелі й показує результати. */
    createShape() {
        const text = id => document.getElementById(id).value;
        const value = id => this.controller.getValue(id);
        const fractal = new Fractal(text('l_axiom'), text('l_rules'), value('l_angle'), value('l_iterations'), value('l_width'));
        this.showResults(fractal);
        return fractal;
    }

    bindEvents() {
        const rebuild = () => {
            this.controller.updateShapeAndRender();
            this.controller.pivotToCenter();
        };
        ['l_axiom', 'l_rules', 'l_angle', 'l_iterations', 'l_width'].forEach(id => {
            document.getElementById(id).addEventListener('input', rebuild);
        });

        document.getElementById('btn_fractal_defaults').addEventListener('click', () => {
            const defaults = Fractal.DEFAULTS;
            document.getElementById('l_axiom').value = defaults.axiom;
            document.getElementById('l_rules').value = defaults.rules;
            this.controller.setValue('l_angle', defaults.angle);
            this.controller.setValue('l_iterations', defaults.iterations);
            this.controller.setValue('l_width', defaults.width);
            rebuild();
        });
    }

    /** Кількість відрізків, крок, довжина кривої та сам рядок, якщо він короткий. */
    showResults(fractal) {
        const format = value => (Math.round(value * 100) / 100).toFixed(2);
        const commands = fractal.commands;
        document.getElementById('l_segments').textContent = fractal.segmentCount;
        document.getElementById('l_step').textContent = format(fractal.step);
        document.getElementById('l_curve_length').textContent = format(fractal.curveLength());
        const completed = fractal.system.completedIterations;
        const limit = completed < fractal.iterations ? ` (рядок задовгий, виконано ітерацій: ${completed})` : '';
        document.getElementById('l_string').textContent = (commands.length <= FractalControls.MAX_SHOWN_LENGTH
            ? commands
            : `${commands.length} символів`) + limit;
    }
}
