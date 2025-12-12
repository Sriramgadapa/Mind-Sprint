// Enhanced demo with ALL visible features working
let gameState = {
    isWalking: false,
    pathPoints: [],
    ownedCells: new Set(),
    enemyCells: new Set(),
    vulnerableCells: new Set(),
    totalXP: 0,
    defenseStreak: 0,
    username: 'Player1',
    level: 1,

    // Fitness metrics
    totalSteps: 0,
    totalDistance: 0,
    totalCalories: 0,
    currentSpeed: 0,
    activeMinutes: 0,
    todaySteps: 0,
    todayDistance: 0,
    todayCalories: 0,
    stepGoal: 10000,

    // Territory features
    cellTimers: new Map(), // h3Index -> expiryTime
    cellStrength: new Map(), // h3Index -> strength (1-3)
    captureHistory: [],
    defenseHistory: [],

    // Player stats
    rank: 0,
    territoriesGained: 0,
    territoriesLost: 0,
    captureStreak: 0,

    // Map layers
    pathLayer: null,
    cellLayers: [],
    watchId: null,
    currentLocation: null,
};

// Initialize map
const map = L.map('map').setView([37.7749, -122.4194], 13);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// Try to get user's location
if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(position => {
        const { latitude, longitude } = position.coords;
        map.setView([latitude, longitude], 15);
        gameState.currentLocation = [latitude, longitude];

        // Add player marker
        L.marker([latitude, longitude], {
            icon: L.divIcon({
                html: '📍',
                className: 'player-marker',
                iconSize: [30, 30]
            })
        }).addTo(map).bindPopup('You are here!');

        // Generate some enemy territories nearby
        generateEnemyTerritories(latitude, longitude);
    });
}

// Generate enemy territories for demo
function generateEnemyTerritories(lat, lon) {
    for (let i = 0; i < 20; i++) {
        const offsetLat = (Math.random() - 0.5) * 0.01;
        const offsetLon = (Math.random() - 0.5) * 0.01;
        const cell = h3.latLngToCell(lat + offsetLat, lon + offsetLon, 10);

        if (!gameState.ownedCells.has(cell)) {
            gameState.enemyCells.add(cell);
            const strength = Math.floor(Math.random() * 3) + 1;
            gameState.cellStrength.set(cell, strength);

            // Set expiry time (random 1-24 hours)
            const expiryTime = Date.now() + (Math.random() * 24 * 60 * 60 * 1000);
            gameState.cellTimers.set(cell, expiryTime);

            drawCell(cell, '#e74c3c', 0.3, strength);
        }
    }
}

// Start walking
function startWalking() {
    if (gameState.isWalking) return;

    gameState.isWalking = true;
    gameState.pathPoints = [];

    document.getElementById('startBtn').style.display = 'none';
    document.getElementById('stopBtn').style.display = 'block';
    document.getElementById('status').textContent = '🚶 Walking... GPS tracking active';

    // Start GPS tracking
    if (navigator.geolocation) {
        gameState.watchId = navigator.geolocation.watchPosition(
            position => {
                const point = [position.coords.latitude, position.coords.longitude];
                gameState.pathPoints.push(point);
                updatePath();
                gameState.currentLocation = point;
            },
            error => console.error('GPS error:', error),
            { enableHighAccuracy: true, maximumAge: 0 }
        );
    }
}

// Stop walking and claim territory
function stopWalking() {
    if (!gameState.isWalking) return;

    gameState.isWalking = false;

    if (gameState.watchId) {
        navigator.geolocation.clearWatch(gameState.watchId);
    }

    document.getElementById('startBtn').style.display = 'block';
    document.getElementById('stopBtn').style.display = 'none';

    if (gameState.pathPoints.length > 0) {
        claimTerritory();
    }
}

// Update path visualization
function updatePath() {
    if (gameState.pathLayer) {
        map.removeLayer(gameState.pathLayer);
    }

    if (gameState.pathPoints.length > 1) {
        gameState.pathLayer = L.polyline(gameState.pathPoints, {
            color: '#3498db',
            weight: 4,
            opacity: 0.7
        }).addTo(map);
    }
}

// Claim territory
function claimTerritory() {
    if (gameState.pathPoints.length < 2) {
        document.getElementById('status').textContent = '❌ Walk more to claim territory';
        return;
    }

    const line = turf.lineString(gameState.pathPoints.map(p => [p[1], p[0]]));
    const buffered = turf.buffer(line, 0.005, { units: 'kilometers' });

    const cells = new Set();
    const bbox = turf.bbox(buffered);

    for (let lat = bbox[1]; lat <= bbox[3]; lat += 0.0001) {
        for (let lon = bbox[0]; lon <= bbox[2]; lon += 0.0001) {
            const point = turf.point([lon, lat]);
            if (turf.booleanPointInPolygon(point, buffered)) {
                const cell = h3.latLngToCell(lat, lon, 10);
                cells.add(cell);
            }
        }
    }

    let cellsClaimed = 0;
    let cellsCaptured = 0;

    cells.forEach(cell => {
        const wasEnemy = gameState.enemyCells.has(cell);
        const wasOwned = gameState.ownedCells.has(cell);

        if (wasEnemy) {
            // Check capture threshold
            const strength = gameState.cellStrength.get(cell) || 1;
            const threshold = strength === 1 ? 30 : strength === 2 ? 50 : 70;
            const captureChance = Math.random() * 100;

            if (captureChance >= threshold) {
                gameState.enemyCells.delete(cell);
                gameState.ownedCells.add(cell);
                gameState.cellStrength.set(cell, 1);
                cellsCaptured++;

                // Add to capture history
                gameState.captureHistory.push({
                    cell,
                    time: new Date(),
                    type: 'capture',
                    strength
                });

                // Animate capture
                animateCapture(cell);
            }
        } else if (!wasOwned) {
            gameState.ownedCells.add(cell);
            gameState.cellStrength.set(cell, 1);
            cellsClaimed++;
        }

        // Set 24h timer
        const expiryTime = Date.now() + (24 * 60 * 60 * 1000);
        gameState.cellTimers.set(cell, expiryTime);

        // Remove old cell layer
        const oldLayer = gameState.cellLayers.find(l => l.cellId === cell);
        if (oldLayer) {
            map.removeLayer(oldLayer.layer);
            gameState.cellLayers = gameState.cellLayers.filter(l => l.cellId !== cell);
        }

        // Draw new cell
        drawCell(cell, '#2ecc71', 0.5, gameState.cellStrength.get(cell));
    });

    const totalNew = cellsClaimed + cellsCaptured;
    const xpEarned = cellsClaimed * 20 + cellsCaptured * 50;
    gameState.totalXP += xpEarned;
    gameState.territoriesGained += totalNew;

    if (cellsCaptured > 0) {
        gameState.captureStreak++;
    }

    // Calculate fitness metrics
    const pathDistance = turf.length(line, { units: 'meters' });
    const steps = Math.floor(pathDistance / 0.762);
    const calories = Math.floor(steps * 0.04);
    const duration = gameState.pathPoints.length * 3;
    const speed = (pathDistance / 1000) / (duration / 3600);

    gameState.totalSteps += steps;
    gameState.totalDistance += pathDistance;
    gameState.totalCalories += calories;
    gameState.todaySteps += steps;
    gameState.todayDistance += pathDistance;
    gameState.todayCalories += calories;
    gameState.currentSpeed = speed;
    gameState.activeMinutes += Math.floor(duration / 60);

    updateAllDisplays();
    checkAchievements();

    document.getElementById('status').textContent = `✅ Territory claimed! ${totalNew} cells, ${xpEarned} XP earned`;

    if (steps > 0) {
        addActivity(`🚶 Walked ${steps} steps, burned ${calories} calories`, '🔥');
    }

    if (cellsCaptured > 0) {
        addActivity(`⚔️ Captured ${cellsCaptured} enemy cells (+${cellsCaptured * 50} XP)`, '⚔️');
        showNotification(`Captured ${cellsCaptured} territories!`, 'success');
    }

    if (cellsClaimed > 0) {
        addActivity(`🗺️ Claimed ${cellsClaimed} new cells (+${cellsClaimed * 20} XP)`, '🗺️');
    }

    gameState.pathPoints = [];
    if (gameState.pathLayer) {
        map.removeLayer(gameState.pathLayer);
    }
}

// Draw cell on map
function drawCell(h3Index, color, opacity, strength = 1) {
    const boundary = h3.cellToBoundary(h3Index);
    const coords = boundary.map(([lat, lng]) => [lat, lng]);

    const polygon = L.polygon(coords, {
        color: color,
        fillColor: color,
        fillOpacity: opacity,
        weight: strength,
    }).addTo(map);

    // Add timer display
    const expiryTime = gameState.cellTimers.get(h3Index);
    if (expiryTime) {
        const hoursLeft = Math.floor((expiryTime - Date.now()) / (1000 * 60 * 60));
        polygon.bindPopup(`
            <strong>Territory Info</strong><br>
            Strength: ${getStrengthName(strength)}<br>
            Expires in: ${hoursLeft}h<br>
            Owner: ${gameState.ownedCells.has(h3Index) ? 'You' : 'Enemy'}
        `);
    }

    gameState.cellLayers.push({ cellId: h3Index, layer: polygon });
}

// Get strength name
function getStrengthName(strength) {
    return strength === 1 ? 'Surface ⭐' : strength === 2 ? 'Stronghold ⭐⭐' : 'Fortress ⭐⭐⭐';
}

// Animate capture
function animateCapture(h3Index) {
    const layer = gameState.cellLayers.find(l => l.cellId === h3Index);
    if (layer) {
        let count = 0;
        const interval = setInterval(() => {
            layer.layer.setStyle({
                fillOpacity: count % 2 === 0 ? 0.8 : 0.3
            });
            count++;
            if (count > 6) {
                clearInterval(interval);
                layer.layer.setStyle({ fillOpacity: 0.5 });
            }
        }, 200);
    }
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'success' ? '#2ecc71' : '#3498db'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Update all displays
function updateAllDisplays() {
    document.getElementById('cells').textContent = gameState.ownedCells.size;
    document.getElementById('area').textContent = (gameState.ownedCells.size * 1500).toLocaleString();
    document.getElementById('xp').textContent = gameState.totalXP.toLocaleString();
    document.getElementById('streak').textContent = gameState.defenseStreak;
    document.getElementById('vulnerable').textContent = gameState.vulnerableCells.size;

    // Calculate level
    gameState.level = Math.floor(Math.sqrt(gameState.totalXP / 100)) + 1;

    if (gameState.ownedCells.size > 0) {
        const rank = Math.max(1, 100 - gameState.ownedCells.size);
        document.getElementById('rank').textContent = `#${rank}`;
        gameState.rank = rank;
    }

    // Update timers every second
    updateTimers();
}

// Update territory timers
function updateTimers() {
    gameState.vulnerableCells.clear();

    gameState.ownedCells.forEach(cell => {
        const expiryTime = gameState.cellTimers.get(cell);
        if (expiryTime) {
            const timeLeft = expiryTime - Date.now();
            const hoursLeft = timeLeft / (1000 * 60 * 60);

            if (hoursLeft < 6) {
                gameState.vulnerableCells.add(cell);

                // Update cell color to show urgency
                const layer = gameState.cellLayers.find(l => l.cellId === cell);
                if (layer) {
                    const urgencyColor = hoursLeft < 2 ? '#e74c3c' : '#f39c12';
                    layer.layer.setStyle({ color: urgencyColor, weight: 3 });
                }
            }

            if (timeLeft <= 0) {
                // Territory expired
                gameState.ownedCells.delete(cell);
                gameState.territoriesLost++;
                const layer = gameState.cellLayers.find(l => l.cellId === cell);
                if (layer) {
                    map.removeLayer(layer.layer);
                    gameState.cellLayers = gameState.cellLayers.filter(l => l.cellId !== cell);
                }
                showNotification(`Territory lost! ${cell}`, 'warning');
            }
        }
    });

    updateAllDisplays();
}

// Check timers every 10 seconds
setInterval(updateTimers, 10000);

// Simulate walk for demo
function simulateWalk() {
    if (!gameState.currentLocation) {
        gameState.currentLocation = [37.7749, -122.4194];
    }

    gameState.pathPoints = [];
    const [lat, lon] = gameState.currentLocation;

    // Generate random walk path
    for (let i = 0; i < 15; i++) {
        const offsetLat = (Math.random() - 0.5) * 0.002;
        const offsetLon = (Math.random() - 0.5) * 0.002;
        gameState.pathPoints.push([lat + offsetLat, lon + offsetLon]);
    }

    updatePath();
    setTimeout(() => {
        claimTerritory();
    }, 500);
}

// Defend territory
function defendTerritory() {
    let defended = 0;

    gameState.vulnerableCells.forEach(cell => {
        const expiryTime = Date.now() + (24 * 60 * 60 * 1000);
        gameState.cellTimers.set(cell, expiryTime);

        // Upgrade strength
        const currentStrength = gameState.cellStrength.get(cell) || 1;
        if (currentStrength < 3) {
            gameState.cellStrength.set(cell, currentStrength + 1);
        }

        defended++;
    });

    if (defended > 0) {
        gameState.defenseStreak++;
        const xp = defended * 15;
        gameState.totalXP += xp;

        addActivity(`🛡️ Defended ${defended} territories (+${xp} XP)`, '🛡️');
        showNotification(`Defended ${defended} territories!`, 'success');
        updateAllDisplays();
    } else {
        showNotification('No vulnerable territories to defend', 'info');
    }
}

// Create challenge
function createChallenge() {
    const challenges = [
        'Walk 5km today',
        'Capture 10 territories',
        'Defend all vulnerable zones',
        'Reach 10,000 steps'
    ];

    const challenge = challenges[Math.floor(Math.random() * challenges.length)];
    showNotification(`New Challenge: ${challenge}`, 'info');
    addActivity(`🎯 New challenge: ${challenge}`, '🎯');
}

// Simulate conquest
function simulateConquest() {
    let conquered = 0;

    gameState.enemyCells.forEach(cell => {
        if (conquered < 5 && Math.random() > 0.5) {
            gameState.enemyCells.delete(cell);
            gameState.ownedCells.add(cell);
            gameState.cellStrength.set(cell, 1);

            const expiryTime = Date.now() + (24 * 60 * 60 * 1000);
            gameState.cellTimers.set(cell, expiryTime);

            conquered++;
            animateCapture(cell);
        }
    });

    if (conquered > 0) {
        const xp = conquered * 50;
        gameState.totalXP += xp;
        gameState.territoriesGained += conquered;
        gameState.captureStreak++;

        addActivity(`⚔️ Conquered ${conquered} enemy territories (+${xp} XP)`, '⚔️');
        showNotification(`Conquered ${conquered} territories!`, 'success');
        updateAllDisplays();
    }
}

// Add activity to feed
function addActivity(message, icon) {
    const feed = document.getElementById('activityFeed');
    if (!feed) return;

    const item = document.createElement('div');
    item.className = 'activity-item';
    item.innerHTML = `
        <span class="activity-icon">${icon}</span>
        <span class="activity-text">${message}</span>
        <span class="activity-time">Just now</span>
    `;

    feed.insertBefore(item, feed.firstChild);

    // Keep only last 10 items
    while (feed.children.length > 10) {
        feed.removeChild(feed.lastChild);
    }
}

// Check achievements
function checkAchievements() {
    const achievements = [
        { id: 'first_claim', name: 'First Steps', check: () => gameState.ownedCells.size >= 1 },
        { id: 'ten_cells', name: 'Territory Builder', check: () => gameState.ownedCells.size >= 10 },
        { id: 'first_capture', name: 'Conqueror', check: () => gameState.captureHistory.length >= 1 },
        { id: 'level_5', name: 'Rising Star', check: () => gameState.level >= 5 },
        { id: 'steps_1k', name: 'Walker', check: () => gameState.todaySteps >= 1000 },
        { id: 'steps_10k', name: 'Marathon', check: () => gameState.todaySteps >= 10000 },
    ];

    achievements.forEach(achievement => {
        if (achievement.check() && !localStorage.getItem(achievement.id)) {
            localStorage.setItem(achievement.id, 'true');
            showNotification(`🏆 Achievement Unlocked: ${achievement.name}!`, 'success');
            addActivity(`🏆 Unlocked: ${achievement.name}`, '🏆');
        }
    });
}

// Initialize
updateAllDisplays();
addActivity('Welcome to Mind Sprint! Start walking to claim territory.', '👋');

// Add CSS for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
    
    .activity-item {
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        margin-bottom: 8px;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: fadeIn 0.3s ease;
    }
    
    .activity-icon {
        font-size: 20px;
    }
    
    .activity-text {
        flex: 1;
        font-size: 14px;
        color: white;
    }
    
    .activity-time {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.5);
    }
    
    .player-marker {
        font-size: 24px;
        text-align: center;
    }
`;
document.head.appendChild(style);

// Leaderboard data
const leaderboardData = [
    { rank: 1, username: 'TerritoryKing', cells: 245, xp: 12500, level: 15 },
    { rank: 2, username: 'WalkMaster', cells: 198, xp: 9800, level: 13 },
    { rank: 3, username: 'CityConqueror', cells: 176, xp: 8900, level: 12 },
    { rank: 4, username: 'StreetRunner', cells: 145, xp: 7200, level: 11 },
    { rank: 5, username: 'MapDominator', cells: 132, xp: 6600, level: 10 },
];

// Update leaderboard display
function updateLeaderboardDisplay() {
    const list = document.getElementById('leaderboardList');
    if (!list) return;

    list.innerHTML = '';

    // Add current player
    const playerData = {
        rank: gameState.rank || 94,
        username: gameState.username,
        cells: gameState.ownedCells.size,
        xp: gameState.totalXP,
        level: gameState.level
    };

    const allPlayers = [...leaderboardData];
    if (gameState.ownedCells.size > 0) {
        allPlayers.push(playerData);
        allPlayers.sort((a, b) => b.cells - a.cells);
        allPlayers.forEach((p, i) => p.rank = i + 1);
    }

    allPlayers.slice(0, 20).forEach(player => {
        const item = document.createElement('div');
        item.className = `leaderboard-item ${player.username === gameState.username ? 'me' : ''}`;

        const rankClass = player.rank === 1 ? 'rank-1' : player.rank === 2 ? 'rank-2' : player.rank === 3 ? 'rank-3' : 'rank-other';

        item.innerHTML = `
            <div class="rank-badge ${rankClass}">${player.rank}</div>
            <div class="player-info">
                <div class="player-name">${player.username}</div>
                <div class="player-stats">${player.cells} cells • ${player.xp.toLocaleString()} XP • Level ${player.level}</div>
            </div>
        `;

        list.appendChild(item);
    });
}

// Achievements data
const achievementsData = [
    { id: 'first_claim', name: 'First Steps', desc: 'Claim your first territory', icon: '🗺️', progress: 0, max: 1 },
    { id: 'ten_cells', name: 'Territory Builder', desc: 'Own 10 territories', icon: '🏗️', progress: 0, max: 10 },
    { id: 'fifty_cells', name: 'Empire Founder', desc: 'Own 50 territories', icon: '👑', progress: 0, max: 50 },
    { id: 'first_capture', name: 'Conqueror', desc: 'Capture an enemy territory', icon: '⚔️', progress: 0, max: 1 },
    { id: 'ten_captures', name: 'Warlord', desc: 'Capture 10 enemy territories', icon: '🛡️', progress: 0, max: 10 },
    { id: 'level_5', name: 'Rising Star', desc: 'Reach level 5', icon: '⭐', progress: 0, max: 5 },
    { id: 'level_10', name: 'Veteran', desc: 'Reach level 10', icon: '💫', progress: 0, max: 10 },
    { id: 'steps_1k', name: 'Walker', desc: 'Walk 1,000 steps in a day', icon: '👣', progress: 0, max: 1000 },
    { id: 'steps_10k', name: 'Marathon', desc: 'Walk 10,000 steps in a day', icon: '🏃', progress: 0, max: 10000 },
    { id: 'defense_streak', name: 'Defender', desc: 'Maintain a 7-day defense streak', icon: '🛡️', progress: 0, max: 7 },
];

// Update achievements display
function updateAchievementsDisplay() {
    const list = document.getElementById('achievementsList');
    if (!list) return;

    list.innerHTML = '';

    achievementsData.forEach(achievement => {
        let progress = 0;

        // Calculate progress
        if (achievement.id === 'first_claim' || achievement.id === 'ten_cells' || achievement.id === 'fifty_cells') {
            progress = gameState.ownedCells.size;
        } else if (achievement.id === 'first_capture' || achievement.id === 'ten_captures') {
            progress = gameState.captureHistory.length;
        } else if (achievement.id === 'level_5' || achievement.id === 'level_10') {
            progress = gameState.level;
        } else if (achievement.id === 'steps_1k' || achievement.id === 'steps_10k') {
            progress = gameState.todaySteps;
        } else if (achievement.id === 'defense_streak') {
            progress = gameState.defenseStreak;
        }

        const unlocked = progress >= achievement.max;
        const progressPercent = Math.min(100, (progress / achievement.max) * 100);

        const card = document.createElement('div');
        card.className = `achievement-card ${unlocked ? 'unlocked' : ''}`;

        card.innerHTML = `
            <div class="achievement-header">
                <div class="achievement-icon">${achievement.icon}</div>
                <div>
                    <div class="achievement-title">${achievement.name}</div>
                    <div class="achievement-desc">${achievement.desc}</div>
                </div>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${progressPercent}%"></div>
            </div>
            <div class="progress-text">${progress} / ${achievement.max}</div>
        `;

        list.appendChild(card);
    });
}

// AI Chat responses
const aiResponses = {
    strategy: [
        "💡 Focus on claiming unclaimed areas first - they're easier and build your base!",
        "🎯 Defend your vulnerable territories before expanding - don't overextend!",
        "⚔️ Target enemy territories with low strength for easier captures!",
        "🗺️ Create connected territory clusters for easier defense!"
    ],
    route: [
        "🗺️ I suggest heading north - there are unclaimed cells 500m away!",
        "📍 Your vulnerable territories are to the east - defend them first!",
        "🎯 High-value zone detected 1km south - worth the walk!",
        "🚶 Circular route recommended: covers 15 cells in 2km!"
    ],
    stats: [
        `📊 You own ${gameState.ownedCells.size} cells covering ${(gameState.ownedCells.size * 1500).toLocaleString()}m²!`,
        `⭐ Level ${gameState.level} with ${gameState.totalXP.toLocaleString()} XP - great progress!`,
        `🏆 Rank #${gameState.rank || 94} globally - keep climbing!`,
        `🔥 ${gameState.captureStreak} capture streak - you're on fire!`
    ],
    fitness: [
        `👣 ${gameState.todaySteps.toLocaleString()} steps today - ${gameState.stepGoal - gameState.todaySteps > 0 ? (gameState.stepGoal - gameState.todaySteps).toLocaleString() + ' to go!' : 'Goal achieved!'}`,
        `🔥 ${gameState.todayCalories} calories burned - excellent work!`,
        `📏 ${(gameState.todayDistance / 1000).toFixed(2)}km walked today!`,
        `⏱️ ${gameState.activeMinutes} active minutes - stay moving!`
    ]
};

// Initialize chat
function initChat() {
    const messages = document.getElementById('chatMessages');
    if (!messages) return;

    addChatMessage('ai', `Hey ${gameState.username}! 🗺️ I'm your AI walking coach. I can help with territory strategies, route suggestions, and achievement tips. What would you like to know?`);
}

// Send chat message
function sendMessage() {
    const input = document.getElementById('chatInput');
    if (!input) return;

    const message = input.value.trim();
    if (!message) return;

    addChatMessage('user', message);
    input.value = '';

    setTimeout(() => {
        const response = getAIResponse(message);
        addChatMessage('ai', response);
    }, 500);
}

// Get AI response
function getAIResponse(message) {
    const lower = message.toLowerCase();

    if (lower.includes('route') || lower.includes('where') || lower.includes('go')) {
        return aiResponses.route[Math.floor(Math.random() * aiResponses.route.length)];
    }

    if (lower.includes('strategy') || lower.includes('tip') || lower.includes('help')) {
        return aiResponses.strategy[Math.floor(Math.random() * aiResponses.strategy.length)];
    }

    if (lower.includes('stats') || lower.includes('progress') || lower.includes('rank')) {
        return aiResponses.stats[Math.floor(Math.random() * aiResponses.stats.length)];
    }

    if (lower.includes('steps') || lower.includes('fitness') || lower.includes('calories')) {
        return aiResponses.fitness[Math.floor(Math.random() * aiResponses.fitness.length)];
    }

    return "💡 I can help with:\n• Route suggestions\n• Territory strategy\n• Your stats & progress\n• Fitness tracking\n\nWhat would you like to know?";
}

// Add chat message
function addChatMessage(sender, text) {
    const messages = document.getElementById('chatMessages');
    if (!messages) return;

    const message = document.createElement('div');
    message.className = `chat-message ${sender}`;

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.textContent = text;

    message.appendChild(bubble);
    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
}

// Announcements data
const announcementsData = [
    { icon: '🏆', message: 'TerritoryKing claimed 50 cells in Downtown!', time: '2m ago', priority: 'high' },
    { icon: '⚔️', message: 'Massive battle in Central Park - 20 players competing!', time: '5m ago', priority: 'high' },
    { icon: '🎯', message: 'New weekly challenge: Walk 100km this week!', time: '15m ago', priority: 'medium' },
    { icon: '📢', message: 'Flash zone active near City Hall - 2× XP for 1 hour!', time: '30m ago', priority: 'high' },
    { icon: '👥', message: '1,234 players active in your city right now!', time: '1h ago', priority: 'low' },
];

// Update announcements display
function updateAnnouncementsDisplay() {
    const feed = document.getElementById('announcementsFeed');
    if (!feed) return;

    feed.innerHTML = '';

    announcementsData.forEach(announcement => {
        const item = document.createElement('div');
        item.className = `announcement-item priority-${announcement.priority}`;

        item.innerHTML = `
            <div class="announcement-header">
                <div class="announcement-icon">${announcement.icon}</div>
                <div class="announcement-message">${announcement.message}</div>
            </div>
            <div class="announcement-time">${announcement.time}</div>
        `;

        feed.appendChild(item);
    });
}

// Initialize all displays
setTimeout(() => {
    updateLeaderboardDisplay();
    updateAchievementsDisplay();
    updateAnnouncementsDisplay();
    initChat();
}, 1000);
