/**
 * Спільні панелі тривимірних фігур (ЛР5–6): зсув і обертання тіла навколо власної точки
 * та параметри триточкової перспективи на площину z = 0.
 */
class Scene3DControls {
    static PROJECTION_DEFAULTS = { alpha: 25, beta: -35, d: 600 };

    constructor(controller) {
        this.controller = controller;
        this.bindEvents();
    }

    /** Матриця проекції з полів панелі; заодно показує відповідні відстані Xs, Ys, Zs. */
    projectionMatrix() {
        const value = id => this.controller.getValue(id);
        // Центр проекції не може лежати на картинній площині
        const d = Math.max(50, value('z_d'));
        const matrix = Transformations3D.projection(value('z_alpha'), value('z_beta'), d);

        const distances = Transformations3D.vanishingDistances(matrix);
        const show = distance => (Number.isFinite(distance) ? String(Math.round(distance)) : '∞');
        document.getElementById('z_xs').textContent = show(distances.xs);
        document.getElementById('z_ys').textContent = show(distances.ys);
        document.getElementById('z_zs').textContent = show(distances.zs);
        return matrix;
    }

    bindEvents() {
        const redraw = () => this.controller.render();
        ['z_alpha', 'z_beta', 'z_d'].forEach(id => document.getElementById(id).addEventListener('input', redraw));

        document.getElementById('btn_projection_defaults_3d').addEventListener('click', () => {
            const defaults = Scene3DControls.PROJECTION_DEFAULTS;
            ['alpha', 'beta', 'd'].forEach(key => this.controller.setValue('z_' + key, defaults[key]));
            redraw();
        });

        document.getElementById('btn_move_3d').addEventListener('click', () => {
            const figure = this.controller.activeFigure;
            if (!figure.is3D) return;
            const value = id => this.controller.getValue(id);
            figure.updateBody();
            figure.scene.move(value('z_dx'), value('z_dy'), value('z_dz'), value('z_ax'), value('z_ay'), value('z_az'));
            redraw();
        });

        document.getElementById('btn_position_reset_3d').addEventListener('click', () => {
            const figure = this.controller.activeFigure;
            if (!figure.is3D) return;
            figure.reset();
            redraw();
        });
    }
}
