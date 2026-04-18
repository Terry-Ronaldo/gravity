// 游戏主类
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // 游戏状态
        this.gameRunning = true;
        this.gameStartTime = Date.now();
        this.blueSurvivalTime = 0;
        this.targetSurvivalTime = 30000; // 目标生存时间：30秒
        
        // 初始化玩家
        this.player1 = new Player(100, this.height / 2, '#ff6b6b', 'player1');
        this.player2 = new Player(this.width - 100, this.height / 2, '#4ecdc4', 'player2');
        this.player2.health = 1; // 一击必杀，只需要1点血
        this.player2.maxHealth = 1;
        this.player2.moveSpeed = 8; // 更快的移动速度帮助生存
        
        // 子弹数组
        this.bullets = [];
        
        // 按键状态
        this.keys = {};
        this.mouse = { x: 0, y: 0, clicked: false };
        
        // 初始化事件监听
        this.initEventListeners();
        
        // 开始游戏循环
        this.gameLoop();
    }
    
    initEventListeners() {
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            // 玩家1射击 (E键)
            if (e.key.toLowerCase() === 'e' && this.gameRunning) {
                this.playerShoot(this.player1);
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // 鼠标事件（蓝色方不再射击，只用于显示方向）
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        
        // 移除蓝色方射击功能
        // this.canvas.addEventListener('mousedown', (e) => {
        //     if (e.button === 0 && this.gameRunning) { // 左键
        //         this.playerShoot(this.player2);
        //     }
        // });
    }
    
    playerShoot(player) {
        const now = Date.now();
        if (now - player.lastShot > player.shootCooldown) {
            let bulletX, bulletY, bulletVelX, bulletVelY;
            const bulletSpeed = player.type === 'player1' ? 10 : 7; // 玩家2子弹速度更慢
            
            if (player === this.player1) {
                // 玩家1向右射击
                bulletX = player.x + player.size;
                bulletY = player.y + player.size / 2;
                bulletVelX = bulletSpeed;
                bulletVelY = 0;
            } else {
                // 玩家2向鼠标方向射击
                const dx = this.mouse.x - (player.x + player.size / 2);
                const dy = this.mouse.y - (player.y + player.size / 2);
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                bulletX = player.x;
                bulletY = player.y + player.size / 2;
                bulletVelX = (dx / distance) * bulletSpeed;
                bulletVelY = (dy / distance) * bulletSpeed;
            }
            
            this.bullets.push(new Bullet(bulletX, bulletY, bulletVelX, bulletVelY, player.color));
            player.lastShot = now;
        }
    }
    
    update() {
        if (!this.gameRunning) return;
        
        // 更新玩家移动
        this.updatePlayerMovement();
        
        // 更新子弹
        this.updateBullets();
        
        // 检查碰撞
        this.checkCollisions();
        
        // 检查游戏结束
        this.checkGameOver();
    }
    
    updatePlayerMovement() {
        // 玩家1移动 (WASD)
        if (this.keys['w'] && this.player1.y > 0) {
            this.player1.y -= this.player1.moveSpeed;
        }
        if (this.keys['s'] && this.player1.y < this.height - this.player1.size) {
            this.player1.y += this.player1.moveSpeed;
        }
        if (this.keys['a'] && this.player1.x > 0) {
            this.player1.x -= this.player1.moveSpeed;
        }
        if (this.keys['d'] && this.player1.x < this.width - this.player1.size) {
            this.player1.x += this.player1.moveSpeed;
        }
        
        // 玩家2移动 (方向键)
        if (this.keys['arrowup'] && this.player2.y > 0) {
            this.player2.y -= this.player2.moveSpeed;
        }
        if (this.keys['arrowdown'] && this.player2.y < this.height - this.player2.size) {
            this.player2.y += this.player2.moveSpeed;
        }
        if (this.keys['arrowleft'] && this.player2.x > 0) {
            this.player2.x -= this.player2.moveSpeed;
        }
        if (this.keys['arrowright'] && this.player2.x < this.width - this.player2.size) {
            this.player2.x += this.player2.moveSpeed;
        }
    }
    
    updateBullets() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.update();
            
            // 移除超出边界的子弹
            if (bullet.x < 0 || bullet.x > this.width || 
                bullet.y < 0 || bullet.y > this.height) {
                this.bullets.splice(i, 1);
            }
        }
    }
    
    checkCollisions() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            // 检查与玩家1的碰撞
            if (bullet.color !== this.player1.color && 
                this.isColliding(bullet, this.player1)) {
                // 红色方子弹一击必杀
                const damage = bullet.color === '#ff6b6b' ? 100 : 20;
                this.player1.health -= damage;
                this.bullets.splice(i, 1);
                continue;
            }
            
            // 检查与玩家2的碰撞
            if (bullet.color !== this.player2.color && 
                this.isColliding(bullet, this.player2)) {
                // 红色方子弹一击必杀
                const damage = bullet.color === '#ff6b6b' ? 100 : 20;
                this.player2.health -= damage;
                this.bullets.splice(i, 1);
            }
        }
    }
    
    isColliding(bullet, player) {
        return bullet.x < player.x + player.size &&
               bullet.x + bullet.size > player.x &&
               bullet.y < player.y + player.size &&
               bullet.y + bullet.size > player.y;
    }
    
    checkGameOver() {
        if (this.player2.health <= 0) {
            // 蓝色方被击中，游戏结束
            this.gameRunning = false;
            this.blueSurvivalTime = Date.now() - this.gameStartTime;
            this.showGameOver('survival');
        } else if (Date.now() - this.gameStartTime >= this.targetSurvivalTime) {
            // 蓝色方成功生存到目标时间
            this.gameRunning = false;
            this.blueSurvivalTime = this.targetSurvivalTime;
            this.showGameOver('success');
        }
    }
    
    showGameOver(result) {
        let message = '';
        if (result === 'survival') {
            const survivalSeconds = (this.blueSurvivalTime / 1000).toFixed(1);
            message = `蓝色方坚持了 ${survivalSeconds} 秒！\n红色方获胜！`;
        } else if (result === 'success') {
            message = `蓝色方成功生存了 ${(this.targetSurvivalTime / 1000).toFixed(0)} 秒！\n蓝色方获胜！`;
        }
        document.getElementById('winnerText').textContent = message;
        document.getElementById('gameOver').style.display = 'block';
    }
    
    render() {
        // 清空画布
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 绘制网格背景
        this.drawGrid();
        
        // 绘制玩家
        this.player1.render(this.ctx);
        this.player2.render(this.ctx);
        
        // 绘制子弹
        this.bullets.forEach(bullet => bullet.render(this.ctx));
        
        // 绘制UI
        this.drawUI();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x <= this.width; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y <= this.height; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }
    
    drawUI() {
        // 绘制血量条
        this.drawHealthBar(this.player1, 20, 20);
        this.drawHealthBar(this.player2, this.width - 220, 20);
        
        // 绘制玩家标识
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '16px Arial';
        this.ctx.fillText('玩家1', 20, 15);
        this.ctx.fillText('玩家2', this.width - 220, 15);
        
        // 绘制生存时间
        if (this.gameRunning) {
            const currentTime = Date.now() - this.gameStartTime;
            const survivalSeconds = (currentTime / 1000).toFixed(1);
            const targetSeconds = (this.targetSurvivalTime / 1000).toFixed(0);
            
            this.ctx.fillStyle = '#4ecdc4';
            this.ctx.font = '20px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`生存时间: ${survivalSeconds} / ${targetSeconds} 秒`, this.width / 2, 30);
            this.ctx.textAlign = 'left';
            
            // 绘制进度条
            const progress = Math.min(currentTime / this.targetSurvivalTime, 1);
            const barWidth = 300;
            const barHeight = 10;
            const barX = (this.width - barWidth) / 2;
            const barY = 40;
            
            // 背景
            this.ctx.fillStyle = '#333';
            this.ctx.fillRect(barX, barY, barWidth, barHeight);
            
            // 进度
            this.ctx.fillStyle = '#4ecdc4';
            this.ctx.fillRect(barX, barY, barWidth * progress, barHeight);
            
            // 边框
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(barX, barY, barWidth, barHeight);
        }
    }
    
    drawHealthBar(player, x, y) {
        const barWidth = 200;
        const barHeight = 20;
        const healthPercent = Math.max(0, player.health / 100);
        
        // 背景
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(x, y, barWidth, barHeight);
        
        // 血量
        this.ctx.fillStyle = player.color;
        this.ctx.fillRect(x, y, barWidth * healthPercent, barHeight);
        
        // 边框
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, barWidth, barHeight);
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 玩家类
class Player {
    constructor(x, y, color, type) {
        this.x = x;
        this.y = y;
        this.size = 40;
        this.color = color;
        this.type = type;
        this.health = 100;
        this.lastShot = 0;
        this.shootCooldown = type === 'player1' ? 200 : 400; // 玩家2射击冷却时间更长
        this.moveSpeed = type === 'player1' ? 5 : 3.5; // 玩家2移动速度更慢
    }
    
    render(ctx) {
        // 绘制玩家主体
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        
        // 绘制边框
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, this.y, this.size, this.size);
        
        // 绘制方向指示器
        this.drawDirectionIndicator(ctx);
    }
    
    drawDirectionIndicator(ctx) {
        ctx.save();
        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        
        if (this.type === 'player1') {
            // 玩家1向右指示
            ctx.fillText('→', this.x + this.size / 2, this.y + this.size / 2 + 4);
        } else {
            // 玩家2显示为圆形（表示可以360度射击）
            ctx.beginPath();
            ctx.arc(this.x + this.size / 2, this.y + this.size / 2, 5, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}

// 子弹类
class Bullet {
    constructor(x, y, velX, velY, color) {
        this.x = x;
        this.y = y;
        this.velX = velX;
        this.velY = velY;
        this.color = color;
        this.size = 6;
    }
    
    update() {
        this.x += this.velX;
        this.y += this.velY;
    }
    
    render(ctx) {
        // 红色方子弹特殊效果（一击必杀）
        if (this.color === '#ff6b6b') {
            // 绘制闪电效果
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.x - 3, this.y - 3);
            ctx.lineTo(this.x + 3, this.y + 3);
            ctx.moveTo(this.x + 3, this.y - 3);
            ctx.lineTo(this.x - 3, this.y + 3);
            ctx.stroke();
            
            // 红色方子弹更大
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2 + 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 强力光晕效果
            ctx.shadowColor = '#ff6b6b';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2 + 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        } else {
            // 普通子弹效果
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 子弹光晕效果
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }
}

// 重新开始游戏函数
function restartGame() {
    document.getElementById('gameOver').style.display = 'none';
    game = new Game();
}

// 启动游戏
let game;
window.addEventListener('load', () => {
    game = new Game();
});