// Точка входу: підключається в index.html останньою, після всіх класів.
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('canvas');
    const container = document.querySelector('.canvas-container');

    // Внутрішній розмір canvas має збігатися з розміром на екрані, інакше картинка розмита
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;

    const renderer = new CanvasRenderer('canvas');
    const scene = new Scene(canvas.width, canvas.height);
    new UIController(scene, renderer);
});
