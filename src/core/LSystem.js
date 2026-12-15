/**
 * L-система (ЛР7): аксіома, правила заміни й кут повороту.
 * Рядок будується паралельним перезаписом, потім малюється «черепашкою»:
 * F - вперед на один крок, + - поворот праворуч на кут, - - ліворуч, [ і ] - запам'ятати й відновити положення.
 * Інші символи під час малювання ігноруються.
 */
class LSystem {
    // Обмеження довжини рядка, щоб велика кількість ітерацій не повісила сторінку
    static MAX_LENGTH = 2000000;

    /**
     * @param {string} axiom початковий рядок
     * @param {Object<string, string>} rules символ -> рядок заміни
     * @param {number} angleDegrees кут повороту
     */
    constructor(axiom, rules, angleDegrees) {
        this.axiom = axiom;
        this.rules = rules;
        this.angle = angleDegrees;
    }

    /** Розбирає правила виду «F -> F-F++F-F» або «F=...», кілька правил - через «;». */
    static parseRules(text) {
        const rules = {};
        text.split(';').forEach(part => {
            const match = part.match(/^\s*(\S)\s*(?:->|=)\s*(\S*)\s*$/);
            if (match) rules[match[1]] = match[2];
        });
        return rules;
    }

    /**
     * Рядок після iterations кроків перезапису; кожен символ, що має правило, замінюється одночасно.
     * Якщо рядок перевищує MAX_LENGTH, перезапис зупиняється; виконана кількість кроків - у completedIterations.
     */
    generate(iterations) {
        let current = this.axiom;
        this.completedIterations = 0;
        for (let step = 0; step < iterations; step++) {
            let next = '';
            for (const symbol of current) {
                next += this.rules[symbol] ?? symbol;
                if (next.length > LSystem.MAX_LENGTH) return current;
            }
            current = next;
            this.completedIterations = step + 1;
        }
        return current;
    }

    /**
     * Маршрут черепашки з одиничним кроком, початок у (0; 0), напрям уздовж осі X.
     * Повертає ламані: нова ламана починається після «]», бо черепашка стрибає назад без лінії.
     */
    static turtle(commands, angleDegrees) {
        const turn = angleDegrees * (Math.PI / 180);
        let state = { x: 0, y: 0, direction: 0 };
        const stack = [];
        const paths = [];
        let path = [{ x: 0, y: 0 }];
        for (const symbol of commands) {
            if (symbol === 'F') {
                state = {
                    x: state.x + Math.cos(state.direction),
                    y: state.y + Math.sin(state.direction),
                    direction: state.direction
                };
                path.push({ x: state.x, y: state.y });
            } else if (symbol === '+') {
                state = { ...state, direction: state.direction - turn };
            } else if (symbol === '-') {
                state = { ...state, direction: state.direction + turn };
            } else if (symbol === '[') {
                stack.push(state);
            } else if (symbol === ']' && stack.length > 0) {
                state = stack.pop();
                if (path.length > 1) paths.push(path);
                path = [{ x: state.x, y: state.y }];
            }
        }
        if (path.length > 1) paths.push(path);
        return paths;
    }
}
