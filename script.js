const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// 鼠标位置
const mouse = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    lastX: canvas.width / 2,
    lastY: canvas.height / 2,
    vx: 0,
    vy: 0,
    isMoving: false,
    stoppedTime: 0,
    trail: []
};

// 粒子类
class Particle {
    constructor(x, y, type = 'wave') {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        this.type = type; // 'wave' 或 'gather'

        if (type === 'wave') {
            // 破浪粒子
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 3;
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed;
            this.life = 255;
            this.maxLife = 255;
            this.radius = 2 + Math.random() * 3;
        } else {
            // 聚集粒子
            const angle = Math.random() * Math.PI * 2;
            const distance = 100 + Math.random() * 300;
            this.x = mouse.x + Math.cos(angle) * distance;
            this.y = mouse.y + Math.sin(angle) * distance;
            this.targetX = mouse.x;
            this.targetY = mouse.y;
            this.life = 255;
            this.maxLife = 255;
            this.radius = 1.5 + Math.random() * 2;
            this.speed = 0.5 + Math.random() * 2;
        }
    }

    update(mouseX, mouseY) {
        if (this.type === 'wave') {
            // 破浪粒子运动
            this.x += this.vx;
            this.y += this.vy;
            this.vx *= 0.98; // 阻尼
            this.vy *= 0.98;
            this.life -= 5;
            this.radius *= 0.98;
        } else {
            // 聚集粒子向鼠标位置移动
            const dx = this.targetX - this.x;
            const dy = this.targetY - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance > 1) {
                const angle = Math.atan2(dy, dx);
                this.x += Math.cos(angle) * this.speed;
                this.y += Math.sin(angle) * this.speed;
            }
            this.life -= 3;
        }
    }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);

        ctx.save();
        ctx.globalAlpha = alpha;

        if (this.type === 'wave') {
            ctx.fillStyle = `hsl(200, 100%, ${60 - alpha * 20}%)`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();

            // 波纹外环
            ctx.strokeStyle = `hsl(200, 100%, 70%)`;
            ctx.lineWidth = 1;
            ctx.globalAlpha = alpha * 0.5;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 2, 0, Math.PI * 2);
            ctx.stroke();
        } else {
            // 聚集粒子
            ctx.fillStyle = `hsl(220, 100%, 60%)`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    isAlive() {
        return this.life > 0;
    }
}

// 线条类
class Line {
    constructor(x1, y1, x2, y2) {
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.life = 200;
        this.maxLife = 200;
    }

    update() {
        this.life -= 4;
    }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha * 0.6;
        ctx.strokeStyle = `hsl(220, 100%, 60%)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.stroke();
        ctx.restore();
    }

    isAlive() {
        return this.life > 0;
    }
}

// 粒子数组
let particles = [];
let lines = [];

// 鼠标事件
document.addEventListener('mousemove', (e) => {
    mouse.lastX = mouse.x;
    mouse.lastY = mouse.y;
    mouse.x = e.clientX;
    mouse.y = e.clientY;

    mouse.vx = mouse.x - mouse.lastX;
    mouse.vy = mouse.y - mouse.lastY;

    const speed = Math.sqrt(mouse.vx * mouse.vx + mouse.vy * mouse.vy);

    if (speed > 0.5) {
        mouse.isMoving = true;
        mouse.stoppedTime = 0;

        // 创建破浪粒子
        const particleCount = Math.ceil(speed / 2);
        for (let i = 0; i < particleCount; i++) {
            const offsetX = (Math.random() - 0.5) * 30;
            const offsetY = (Math.random() - 0.5) * 30;
            particles.push(new Particle(mouse.x + offsetX, mouse.y + offsetY, 'wave'));
        }

        // 记录鼠标轨迹
        mouse.trail.push({
            x: mouse.x,
            y: mouse.y,
            time: Date.now()
        });

        // 保持轨迹数量
        if (mouse.trail.length > 20) {
            mouse.trail.shift();
        }

        // 创建连接线
        if (mouse.trail.length > 1) {
            const prev = mouse.trail[mouse.trail.length - 2];
            lines.push(new Line(prev.x, prev.y, mouse.x, mouse.y));
        }
    } else {
        mouse.isMoving = false;
        mouse.stoppedTime++;
    }
});

// 当鼠标停止时创建聚集效果
let gatherCreated = false;
function updateGatherEffect() {
    if (!mouse.isMoving && mouse.stoppedTime > 10 && !gatherCreated) {
        gatherCreated = true;
        // 创建聚集粒子
        const gatherCount = 50;
        for (let i = 0; i < gatherCount; i++) {
            particles.push(new Particle(mouse.x, mouse.y, 'gather'));
        }
    }

    if (mouse.isMoving) {
        gatherCreated = false;
        mouse.trail = [];
    }
}

// 窗口大小改变
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});

// 动画循环
function animate() {
    // 清空画布，使用半透明背景创建拖影效果
    ctx.fillStyle = 'rgba(26, 26, 46, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 更新和绘制粒子
    particles = particles.filter(p => p.isAlive());
    particles.forEach(p => {
        p.update(mouse.x, mouse.y);
        p.draw(ctx);
    });

    // 更新和绘制线条
    lines = lines.filter(l => l.isAlive());
    lines.forEach(l => {
        l.update();
        l.draw(ctx);
    });

    // 绘制鼠标指针
    drawCursor();

    // 更新聚集效果
    updateGatherEffect();

    requestAnimationFrame(animate);
}

// 绘制自定义光标
function drawCursor() {
    ctx.save();

    // 外层圆
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 15, 0, Math.PI * 2);
    ctx.stroke();

    // 内层圆
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 8, 0, Math.PI * 2);
    ctx.stroke();

    // 中心点
    ctx.fillStyle = 'rgba(100, 200, 255, 1)';
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// 启动动画
animate();
