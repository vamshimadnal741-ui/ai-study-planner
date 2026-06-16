/**
 * Utility functions for the AI Study Planner
 */

// Generate a random ID
export function generateId() {
    return '_' + Math.random().toString(36).substr(2, 9);
}

// Format date to readable string (e.g. Jun 18, 2026)
export function formatDate(dateString) {
    if (!dateString) return 'No deadline';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

// Calculate days remaining and return a user-friendly badge state
export function getDeadlineStatus(dateString) {
    if (!dateString) return { text: 'No deadline', class: 'no-deadline', daysLeft: Infinity };
    
    const deadline = new Date(dateString);
    deadline.setHours(0, 0, 0, 0);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const diffTime = deadline - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
        return { 
            text: `Overdue by ${Math.abs(diffDays)}d`, 
            class: 'status-overdue', 
            daysLeft: diffDays 
        };
    } else if (diffDays === 0) {
        return { 
            text: 'Due Today', 
            class: 'status-today', 
            daysLeft: 0 
        };
    } else if (diffDays === 1) {
        return { 
            text: 'Due Tomorrow', 
            class: 'status-tomorrow', 
            daysLeft: 1 
        };
    } else {
        return { 
            text: `${diffDays} days left`, 
            class: 'status-coming', 
            daysLeft: diffDays 
        };
    }
}

// Display Toast Notifications
export function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Choose icon based on type
    let icon = '💡';
    if (type === 'success') icon = '✅';
    else if (type === 'error') icon = '❌';
    else if (type === 'warning') icon = '⚠️';
    else if (type === 'info') icon = '✨';
    
    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-message">${message}</span>
        <button class="toast-close">&times;</button>
    `;
    
    container.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    // Auto remove
    const timer = setTimeout(() => {
        removeToast(toast);
    }, 4000);
    
    // Close button
    toast.querySelector('.toast-close').addEventListener('click', () => {
        clearTimeout(timer);
        removeToast(toast);
    });
}

function removeToast(toast) {
    toast.classList.remove('show');
    toast.classList.add('hide');
    toast.addEventListener('transitionend', () => {
        toast.remove();
    });
}

// Custom canvas-based confetti explosion
export function triggerConfetti() {
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9999';
    document.body.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });
    
    const colors = [
        '#6366f1', '#8b5cf6', '#3b82f6', '#10b981', 
        '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'
    ];
    
    const particles = [];
    const particleCount = 120;
    
    class Particle {
        constructor() {
            this.x = width / 2;
            this.y = height + 50; // start slightly below the screen
            this.vx = (Math.random() - 0.5) * 20; // shoot wide
            this.vy = -(Math.random() * 15 + 15); // shoot up high
            this.size = Math.random() * 8 + 6;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.gravity = 0.45;
            this.rotation = Math.random() * 360;
            this.rotationSpeed = (Math.random() - 0.5) * 10;
            this.opacity = 1;
            this.decay = Math.random() * 0.01 + 0.015;
            this.wobble = Math.random() * 10;
            this.wobbleSpeed = Math.random() * 0.1;
        }
        
        update() {
            this.vy += this.gravity;
            this.x += this.vx + Math.sin(this.wobble) * 0.5;
            this.y += this.vy;
            this.rotation += this.rotationSpeed;
            this.opacity -= this.decay;
            this.wobble += this.wobbleSpeed;
            return this.opacity > 0;
        }
        
        draw() {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate((this.rotation * Math.PI) / 180);
            ctx.globalAlpha = this.opacity;
            ctx.fillStyle = this.color;
            // Draw a decorative shape (rectangle or triangle)
            if (this.size % 2 === 0) {
                ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size * 1.5);
            } else {
                ctx.beginPath();
                ctx.moveTo(0, -this.size / 2);
                ctx.lineTo(this.size / 2, this.size / 2);
                ctx.lineTo(-this.size / 2, this.size / 2);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }
    }
    
    // Initialize particles from the center bottom
    for (let i = 0; i < particleCount; i++) {
        // distribute start positions slightly across the bottom half
        const p = new Particle();
        p.x = Math.random() * width;
        p.y = height + 10;
        p.vy = -(Math.random() * 12 + 10);
        p.vx = (Math.random() - 0.5) * 8;
        particles.push(p);
    }
    
    function animate() {
        ctx.clearRect(0, 0, width, height);
        
        let activeParticles = 0;
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            if (p.opacity > 0) {
                p.draw();
                p.update();
                activeParticles++;
            }
        }
        
        if (activeParticles > 0) {
            requestAnimationFrame(animate);
        } else {
            canvas.remove();
        }
    }
    
    animate();
}
