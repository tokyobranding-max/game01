class OrbitGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();

        this.score = 0;
        this.level = 1;
        this.gameRunning = true;
        this.gameOver = false;

        // Game objects
        this.player = {
            angle: 0,
            radius: 120,
            size: 8,
            shootCooldown: 0,
            shootDelay: 20
        };

        this.bullets = [];
        this.enemies = [];
        this.particles = [];

        // Input handling
        this.keys = {};
        this.setupInput();

        // Game state
        this.enemySpawnTimer = 0;
        this.enemySpawnRate = 120;

        this.initLevel();
        this.gameLoop();
    }

    setupCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.centerX = this.canvas.width / 2;
        this.centerY = this.canvas.height / 2;
    }

    setupInput() {
        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            if (e.key === ' ') {
                e.preventDefault();
                this.shoot();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });

        // Button controls
        document.getElementById('leftBtn').addEventListener('mousedown', () => {
            this.keys['ArrowLeft'] = true;
        });
        document.getElementById('leftBtn').addEventListener('mouseup', () => {
            this.keys['ArrowLeft'] = false;
        });
        document.getElementById('leftBtn').addEventListener('touchstart', () => {
            this.keys['ArrowLeft'] = true;
        });
        document.getElementById('leftBtn').addEventListener('touchend', () => {
            this.keys['ArrowLeft'] = false;
        });

        document.getElementById('rightBtn').addEventListener('mousedown', () => {
            this.keys['ArrowRight'] = true;
        });
        document.getElementById('rightBtn').addEventListener('mouseup', () => {
            this.keys['ArrowRight'] = false;
        });
        document.getElementById('rightBtn').addEventListener('touchstart', () => {
            this.keys['ArrowRight'] = true;
        });
        document.getElementById('rightBtn').addEventListener('touchend', () => {
            this.keys['ArrowRight'] = false;
        });

        document.getElementById('shootBtn').addEventListener('click', () => {
            this.shoot();
        });
    }

    initLevel() {
        this.enemies = [];
        this.bullets = [];
        this.particles = [];
        this.enemySpawnTimer = 0;
        this.enemySpawnRate = Math.max(60, 120 - this.level * 10);

        // Update progress dots
        this.updateProgressDots();
    }

    updateProgressDots() {
        const container = document.getElementById('progressDots');
        const levelNum = document.getElementById('levelNum');

        levelNum.textContent = this.level;
        container.innerHTML = '';

        // Show progress dots up to level (max 5)
        const maxDots = Math.min(5, Math.max(1, this.level));
        for (let i = 0; i < maxDots; i++) {
            const dot = document.createElement('div');
            dot.className = 'progress-dot';
            if (i < this.level) {
                dot.classList.add('active');
            }
            container.appendChild(dot);
        }
    }

    shoot() {
        if (this.player.shootCooldown > 0) return;

        const bulletX = this.centerX + Math.cos(this.player.angle) * this.player.radius;
        const bulletY = this.centerY + Math.sin(this.player.angle) * this.player.radius;

        const angle = this.player.angle;
        this.bullets.push({
            x: bulletX,
            y: bulletY,
            vx: Math.cos(angle) * 8,
            vy: Math.sin(angle) * 8,
            life: 120
        });

        this.player.shootCooldown = this.player.shootDelay;
    }

    spawnEnemy() {
        const angle = Math.random() * Math.PI * 2;
        const distance = this.player.radius + 80;

        // More enemy variety
        const typeRoll = Math.random();
        let enemyType, size;

        if (typeRoll < 0.4) {
            enemyType = 'star';
            size = 6;
        } else if (typeRoll < 0.7) {
            enemyType = 'dot';
            size = 4;
        } else if (typeRoll < 0.85) {
            enemyType = 'square';
            size = 5;
        } else {
            enemyType = 'triangle';
            size = 5;
        }

        this.enemies.push({
            x: this.centerX + Math.cos(angle) * distance,
            y: this.centerY + Math.sin(angle) * distance,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            size: size,
            type: enemyType,
            health: 1,
            rotation: Math.random() * Math.PI * 2
        });
    }

    update() {
        if (!this.gameRunning || this.gameOver) return;

        // Update player
        if (this.keys['ArrowLeft'] || this.keys['a']) {
            this.player.angle -= 0.08;
        }
        if (this.keys['ArrowRight'] || this.keys['d']) {
            this.player.angle += 0.08;
        }

        this.player.shootCooldown--;

        // Update bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;
            bullet.life--;

            if (bullet.life <= 0) {
                this.bullets.splice(i, 1);
                continue;
            }

            // Check collision with enemies
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];
                const dx = bullet.x - enemy.x;
                const dy = bullet.y - enemy.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < enemy.size + 3) {
                    this.createExplosion(enemy.x, enemy.y);
                    this.enemies.splice(j, 1);
                    this.bullets.splice(i, 1);
                    this.score += 10;
                    document.getElementById('score').textContent = this.score;
                    break;
                }
            }
        }

        // Update enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.x += enemy.vx;
            enemy.y += enemy.vy;

            // Boundary check
            if (enemy.x < -50 || enemy.x > this.canvas.width + 50 ||
                enemy.y < -50 || enemy.y > this.canvas.height + 50) {
                this.enemies.splice(i, 1);
                continue;
            }

            // Check collision with player
            const playerX = this.centerX + Math.cos(this.player.angle) * this.player.radius;
            const playerY = this.centerY + Math.sin(this.player.angle) * this.player.radius;
            const dx = playerX - enemy.x;
            const dy = playerY - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < this.player.size + enemy.size) {
                this.gameOver = true;
                this.showGameOver();
            }
        }

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            p.vy += 0.1; // gravity

            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        // Spawn enemies
        this.enemySpawnTimer++;
        if (this.enemySpawnTimer > this.enemySpawnRate) {
            this.spawnEnemy();
            this.enemySpawnTimer = 0;
        }

        // Check level completion (when enough enemies defeated)
        if (this.score > 0 && this.score % (this.level * 50) === 0 && this.score > this.level * 50 - 1) {
            if (this.score === this.level * 50) {
                this.levelComplete();
            }
        }
    }

    createExplosion(x, y) {
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * 3,
                vy: Math.sin(angle) * 3,
                life: 20,
                size: 3
            });
        }
    }

    draw() {
        // Clear canvas with white background
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw decorative background elements
        this.ctx.strokeStyle = '#f0f0f0';
        this.ctx.lineWidth = 1;

        // Decorative circles in background
        for (let i = 1; i <= 3; i++) {
            this.ctx.globalAlpha = 0.15;
            this.ctx.beginPath();
            this.ctx.arc(this.centerX, this.centerY, this.player.radius * (0.3 * i), 0, Math.PI * 2);
            this.ctx.stroke();
        }
        this.ctx.globalAlpha = 1;

        // Draw center planet (filled black circle)
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(this.centerX, this.centerY, 28, 0, Math.PI * 2);
        this.ctx.fill();

        // Draw orbit line
        this.ctx.strokeStyle = '#e0e0e0';
        this.ctx.lineWidth = 1.5;
        this.ctx.setLineDash([4, 4]);
        this.ctx.beginPath();
        this.ctx.arc(this.centerX, this.centerY, this.player.radius, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        // Draw crosshair at center
        this.ctx.strokeStyle = '#d0d0d0';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(this.centerX - 18, this.centerY);
        this.ctx.lineTo(this.centerX + 18, this.centerY);
        this.ctx.moveTo(this.centerX, this.centerY - 18);
        this.ctx.lineTo(this.centerX, this.centerY + 18);
        this.ctx.stroke();

        // Draw player
        const playerX = this.centerX + Math.cos(this.player.angle) * this.player.radius;
        const playerY = this.centerY + Math.sin(this.player.angle) * this.player.radius;

        this.ctx.save();
        this.ctx.translate(playerX, playerY);
        this.ctx.rotate(this.player.angle + Math.PI / 2);

        // Draw player triangle with better styling
        this.ctx.fillStyle = '#fff';
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 2.5;
        this.ctx.beginPath();
        this.ctx.moveTo(0, -12);
        this.ctx.lineTo(-7, 8);
        this.ctx.lineTo(7, 8);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.restore();

        // Draw small indicator circles around player
        this.ctx.fillStyle = '#fff';
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1.5;

        for (let i = -1; i <= 1; i += 2) {
            const indicatorAngle = this.player.angle + (Math.PI / 2) * i;
            const indX = this.centerX + Math.cos(indicatorAngle) * this.player.radius;
            const indY = this.centerY + Math.sin(indicatorAngle) * this.player.radius;
            this.ctx.beginPath();
            this.ctx.arc(indX, indY, 3, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();
        }

        // Draw bullets with better visibility
        for (const bullet of this.bullets) {
            this.ctx.fillStyle = '#000';
            this.ctx.beginPath();
            this.ctx.arc(bullet.x, bullet.y, 2.5, 0, Math.PI * 2);
            this.ctx.fill();

            // Small trail effect
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.beginPath();
            this.ctx.arc(bullet.x - bullet.vx * 2, bullet.y - bullet.vy * 2, 1.5, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // Draw enemies
        for (const enemy of this.enemies) {
            this.ctx.fillStyle = '#000';
            this.ctx.strokeStyle = '#000';

            switch (enemy.type) {
                case 'star':
                    this.drawStar(enemy.x, enemy.y, enemy.size);
                    break;
                case 'square':
                    this.ctx.save();
                    this.ctx.translate(enemy.x, enemy.y);
                    this.ctx.rotate(enemy.rotation);
                    this.ctx.fillRect(-enemy.size, -enemy.size, enemy.size * 2, enemy.size * 2);
                    this.ctx.restore();
                    break;
                case 'triangle':
                    this.ctx.save();
                    this.ctx.translate(enemy.x, enemy.y);
                    this.ctx.rotate(enemy.rotation);
                    this.ctx.beginPath();
                    this.ctx.moveTo(0, -enemy.size - 2);
                    this.ctx.lineTo(-enemy.size - 2, enemy.size);
                    this.ctx.lineTo(enemy.size + 2, enemy.size);
                    this.ctx.closePath();
                    this.ctx.fill();
                    this.ctx.restore();
                    break;
                case 'dot':
                default:
                    this.ctx.beginPath();
                    this.ctx.arc(enemy.x, enemy.y, enemy.size, 0, Math.PI * 2);
                    this.ctx.fill();
                    break;
            }
        }

        // Draw particles
        for (const p of this.particles) {
            this.ctx.fillStyle = `rgba(0, 0, 0, ${p.life / 20})`;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    drawStar(x, y, size) {
        const points = 5;
        const outerRadius = size + 1;
        const innerRadius = size * 0.4;

        this.ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i * Math.PI) / points - Math.PI / 2;
            const px = x + Math.cos(angle) * radius;
            const py = y + Math.sin(angle) * radius;

            if (i === 0) {
                this.ctx.moveTo(px, py);
            } else {
                this.ctx.lineTo(px, py);
            }
        }
        this.ctx.closePath();
        this.ctx.fill();
    }

    gameLoop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }

    showGameOver() {
        const modal = document.getElementById('gameOverModal');
        document.getElementById('gameOverScore').textContent = `Final Score: ${this.score}`;
        modal.classList.add('show');

        document.getElementById('restartBtn').onclick = () => {
            location.reload();
        };
    }

    levelComplete() {
        this.gameRunning = false;
        const modal = document.getElementById('levelCompleteModal');
        document.getElementById('levelCompleteScore').textContent = `Score: ${this.score}`;
        modal.classList.add('show');

        document.getElementById('nextLevelBtn').onclick = () => {
            this.level++;
            this.gameRunning = true;
            this.gameOver = false;
            this.initLevel();
            modal.classList.remove('show');
        };
    }
}

// Initialize game when page loads
window.addEventListener('DOMContentLoaded', () => {
    new OrbitGame();
});
