/**
 * Зірчаста призма (ЛР5): основи - зірки з rays променями в площинах y = 0 і y = height, бічні ребра вертикальні.
 * Координати в мм у власній системі тіла, до евклідових перетворень.
 */
class StarPrism {
    static DEFAULTS = { rays: 5, outerRadius: 60, innerRadius: 25, height: 40, scale: 1 };

    constructor(rays, outerRadius, innerRadius, height, scale) {
        this.rays = Math.max(3, Math.round(rays));
        this.outerRadius = outerRadius;
        this.innerRadius = innerRadius;
        this.height = height;
        this.scale = scale;
        this.build();
    }

    /** Вершини двох основ і ребра. */
    build() {
        const count = this.rays * 2;
        this.bottom = [];
        this.top = [];
        for (let index = 0; index < count; index++) {
            // Парні вершини - кінці променів, непарні - западини між ними
            const radius = index % 2 === 0 ? this.outerRadius : this.innerRadius;
            const angle = Math.PI / 2 + index * Math.PI / this.rays;
            const x = radius * Math.cos(angle) * this.scale;
            const z = radius * Math.sin(angle) * this.scale;
            this.bottom.push({ x, y: 0, z });
            this.top.push({ x, y: this.height * this.scale, z });
        }
        // Точка всередині тіла, навколо якої воно обертається
        this.center = { x: 0, y: this.height * this.scale / 2, z: 0 };
    }

    /** Ламані ребер: дві замкнені основи і бічні ребра. */
    getEdges() {
        const edges = [
            [...this.bottom, this.bottom[0]],
            [...this.top, this.top[0]]
        ];
        this.bottom.forEach((point, index) => edges.push([point, this.top[index]]));
        return edges;
    }
}
