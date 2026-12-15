/** Малює готові дані сцени на canvas і переводить координати між мишею, canvas і осями. */
class CanvasRenderer {
    /** Прив'язується до canvas з id canvasId. */
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.context = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.pan = { x: 0, y: 0 };
    }

    /** Початок осей на canvas: 50 px від лівого нижнього кута плюс зсув перегляду. */
    get origin() {
        return { x: 50 + this.pan.x, y: this.height - 50 + this.pan.y };
    }

    /** Очищає canvas. */
    clear() {
        this.context.clearRect(0, 0, this.width, this.height);
    }

    /** Переводить координати миші в пікселі canvas (Y вниз). */
    clientToCanvas(clientX, clientY) {
        // CSS може розтягнути canvas, тож видимий розмір відрізняється від внутрішнього
        const bounds = this.canvas.getBoundingClientRect();
        return {
            x: (clientX - bounds.left) * (this.width / bounds.width),
            y: (clientY - bounds.top) * (this.height / bounds.height)
        };
    }

    /** Переводить координати миші в пікселі відносно початку осей (Y вгору). */
    screenToWorld(clientX, clientY) {
        const canvasPoint = this.clientToCanvas(clientX, clientY);
        const origin = this.origin;
        return { x: canvasPoint.x - origin.x, y: origin.y - canvasPoint.y };
    }

    /** Зсув перегляду, за якого початок осей стоїть у центрі canvas. */
    centeredPan() {
        return { x: this.width / 2 - 50, y: 50 - this.height / 2 };
    }

    /** Зсуває перегляд; координати сцени не змінюються. */
    panBy(dx, dy) {
        this.pan.x += dx;
        this.pan.y += dy;
    }

    /** Переводить пікселі відносно осей (Y вгору) у пікселі canvas (Y вниз). */
    toScreen(point) {
        const origin = this.origin;
        return { x: origin.x + point.x, y: origin.y - point.y };
    }

    /** Малює кадр з нуля: сітка, осі, підписи, деталь, pivot; пізніші шари лягають зверху. */
    draw(renderData) {
        this.clear();
        const context = this.context;

        context.strokeStyle = '#e0e0e0';
        context.lineWidth = 1;
        renderData.gridData.grid.forEach(path => this.drawPath(path));

        context.strokeStyle = '#ff0000';
        context.lineWidth = 2;
        renderData.gridData.axisX.forEach(path => this.drawPath(path));

        context.strokeStyle = '#00aa00';
        context.lineWidth = 2;
        renderData.gridData.axisY.forEach(path => this.drawPath(path));

        // Вісь Z є лише у тривимірній сцені (ЛР5)
        if (renderData.gridData.axisZ) {
            context.strokeStyle = '#0000ff';
            context.lineWidth = 2;
            renderData.gridData.axisZ.forEach(path => this.drawPath(path));
        }

        this.drawTicks(renderData.ticks);

        context.strokeStyle = '#0000ff';
        context.lineWidth = 2;
        renderData.shapePaths.forEach(path => this.drawPath(path));

        renderData.overlays.forEach(overlay => {
            context.strokeStyle = overlay.color;
            context.lineWidth = overlay.lineWidth || 2;
            overlay.paths.forEach(path => this.drawPath(path));
        });

        if (renderData.pivot.show) {
            const screenPoint = this.toScreen(renderData.pivot);
            context.fillStyle = '#ff8800';
            context.beginPath();
            context.arc(screenPoint.x, screenPoint.y, 4, 0, Math.PI * 2);
            context.fill();
            // Кільце навколо цятки, щоб у pivot було легше влучити курсором
            context.strokeStyle = '#ff8800';
            context.lineWidth = 1;
            context.beginPath();
            context.arc(screenPoint.x, screenPoint.y, 9, 0, Math.PI * 2);
            context.stroke();
        }
    }

    /** Малює числа вздовж осей, пропускаючи ті, що за межами canvas або налазять на сусідні. */
    drawTicks(ticks) {
        const context = this.context;
        context.fillStyle = '#333';
        context.strokeStyle = '#333';
        context.lineWidth = 1;
        context.font = '11px sans-serif';
        // Під проекцією підписи збігаються до горизонту й злипаються
        const lastPointByAxis = {};
        ticks.forEach(tick => {
            const screenPoint = this.toScreen(tick);
            if (screenPoint.x < -20 || screenPoint.x > this.width + 20 || screenPoint.y < -20 || screenPoint.y > this.height + 20) return;
            const previousPoint = lastPointByAxis[tick.axis];
            if (previousPoint && Math.hypot(screenPoint.x - previousPoint.x, screenPoint.y - previousPoint.y) < 26) return;
            lastPointByAxis[tick.axis] = screenPoint;
            if (tick.axis === 'x') {
                context.textAlign = 'center';
                context.fillText(tick.text, screenPoint.x, screenPoint.y + 16);
            } else if (tick.axis === 'y') {
                context.textAlign = 'right';
                context.fillText(tick.text, screenPoint.x - 6, screenPoint.y + 4);
            } else {
                context.textAlign = 'right';
                context.fillText(tick.text, screenPoint.x - 6, screenPoint.y + 14);
            }
        });
    }

    /** Малює одну ламану. */
    drawPath(points) {
        if (points.length === 0) return;
        const context = this.context;
        const first = this.toScreen(points[0]);
        context.beginPath();
        context.moveTo(first.x, first.y);
        for (let index = 1; index < points.length; index++) {
            const screenPoint = this.toScreen(points[index]);
            context.lineTo(screenPoint.x, screenPoint.y);
        }
        context.stroke();
    }
}
