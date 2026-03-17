import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

// 引入分离出去的数据字典
import projectData from './src/data/projects.json';

// ==========================================
// 1. 初始化场景：调整雾效，使远景更具无限感
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
// Slightly warmer paper for a printmaking/brutalist poster vibe
const paperColor = 0xf8f5ee;
scene.background = new THREE.Color(paperColor);
// 优化：雾效起点推远，终点拉长，过渡更柔和
scene.fog = new THREE.Fog(paperColor, 10, 45); 

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
// 调整基础高度为 2.4，让人物显得更高
const baseCameraY = 3;
camera.position.set(0, baseCameraY, 16);
// 旋转相机 180 度，使其直接面对电视机所在的墙面
camera.rotation.y = Math.PI; 

const renderer = new THREE.WebGLRenderer({ 
    antialias: true, 
    alpha: true,
    powerPreference: "high-performance"
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 限制最高像素比，优化性能

// 性能优化设置
renderer.shadowMap.enabled = false; // 禁用阴影以提高性能
renderer.outputColorSpace = THREE.SRGBColorSpace;

container.appendChild(renderer.domElement);

// ==========================================
// 2. 动态极简材质 
// ==========================================
function createPaperBase(ctx, w, h, base = '#f8f5ee') {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // paper fiber specks
    for (let i = 0; i < 3800; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const a = Math.random() * 0.06;
        ctx.fillStyle = `rgba(16,16,16,${a})`;
        ctx.fillRect(x, y, 1, 1);
    }

    // subtle cloudy wash
    ctx.globalAlpha = 0.065;
    for (let i = 0; i < 26; i++) {
        const rx = Math.random() * w;
        const ry = Math.random() * h;
        const r = 80 + Math.random() * 220;
        const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, r);
        g.addColorStop(0, 'rgba(16,16,16,0.55)');
        g.addColorStop(1, 'rgba(16,16,16,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function roughRectPath(ctx, x, y, w, h, rough = 10) {
    const j = () => (Math.random() - 0.5) * rough;
    ctx.beginPath();
    ctx.moveTo(x + j(), y + j());
    ctx.lineTo(x + w + j(), y + j());
    ctx.lineTo(x + w + j(), y + h + j());
    ctx.lineTo(x + j(), y + h + j());
    ctx.closePath();
}

function drawCollageBlock(ctx, opts) {
    const {
        x, y, w, h,
        fill,
        alpha = 0.85,
        rough = 14,
        stroke = 'rgba(16,16,16,0.18)',
        strokeWidth = 2,
        shadow = false,
        angle = 0
    } = opts;

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(angle);
    ctx.translate(-(x + w / 2), -(y + h / 2));

    if (shadow) {
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = 'rgba(16,16,16,1)';
        roughRectPath(ctx, x + 8, y + 10, w, h, rough);
        ctx.fill();
    }

    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    roughRectPath(ctx, x, y, w, h, rough);
    ctx.fill();

    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.setLineDash([10, 8]);
    roughRectPath(ctx, x, y, w, h, rough);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
    ctx.globalAlpha = 1;
}

function drawScribbles(ctx, w, h, count = 10) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = 'rgba(16,16,16,0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < count; i++) {
        const x0 = Math.random() * w;
        const y0 = Math.random() * h;
        const len = 120 + Math.random() * 340;
        const a = Math.random() * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (let t = 0; t <= 1; t += 0.1) {
            const wobble = Math.sin((t * 10 + Math.random()) * 0.8) * (3 + Math.random() * 6);
            const x = x0 + Math.cos(a) * len * t + wobble;
            const y = y0 + Math.sin(a) * len * t + wobble;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    ctx.restore();
}

function createCollageTexture(variant = 'wallLight') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d', { alpha: false });

    // palette inspired by the reference image: muted, dusty, paper-first
    const palette = {
        paper: '#f8f5ee',
        cloud: '#f2efe7',
        sand: '#d9c28b',
        sage: '#879a82',
        teal: '#7ea6ad',
        blush: '#d7a9a5',
        slate: '#6e8190',
        graphite: 'rgba(16,16,16,0.55)'
    };

    const base =
        variant === 'wallAccent' ? '#f5eee9' :
        variant === 'floor' ? '#f3f0e9' :
        palette.paper;

    createPaperBase(ctx, 1024, 1024, base);

    // big structure blocks (like collage planes)
    if (variant === 'wallLight') {
        drawCollageBlock(ctx, { x: 90, y: 120, w: 360, h: 210, fill: palette.sand, alpha: 0.55, rough: 18, shadow: true, angle: -0.02 });
        drawCollageBlock(ctx, { x: 520, y: 80, w: 420, h: 300, fill: palette.teal, alpha: 0.45, rough: 20, shadow: false, angle: 0.01 });
        drawCollageBlock(ctx, { x: 120, y: 560, w: 300, h: 360, fill: palette.sage, alpha: 0.35, rough: 22, shadow: false, angle: 0.02 });
        drawCollageBlock(ctx, { x: 610, y: 560, w: 330, h: 240, fill: palette.blush, alpha: 0.35, rough: 22, shadow: true, angle: -0.015 });
    } else if (variant === 'wallAccent') {
        drawCollageBlock(ctx, { x: 90, y: 90, w: 520, h: 340, fill: palette.blush, alpha: 0.50, rough: 22, shadow: true, angle: -0.01 });
        drawCollageBlock(ctx, { x: 560, y: 260, w: 360, h: 420, fill: palette.teal, alpha: 0.42, rough: 20, shadow: false, angle: 0.02 });
        drawCollageBlock(ctx, { x: 120, y: 560, w: 420, h: 340, fill: palette.sand, alpha: 0.38, rough: 18, shadow: false, angle: 0.008 });
    } else if (variant === 'floor') {
        // floor: keep it calmer, with a "runner" strip in the center
        drawCollageBlock(ctx, { x: 80, y: 160, w: 860, h: 700, fill: palette.cloud, alpha: 0.55, rough: 26, shadow: false, angle: 0 });
        drawCollageBlock(ctx, { x: 390, y: 80, w: 260, h: 880, fill: palette.slate, alpha: 0.30, rough: 18, shadow: true, angle: 0 });

        // runner pattern
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = 'rgba(16,16,16,0.35)';
        ctx.lineWidth = 2;
        for (let y = 120; y < 920; y += 56) {
            ctx.strokeRect(410, y, 220, 28);
        }
        ctx.restore();
    }

    // minimal grid hints (very faint, so it reads as collage-architectural)
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.strokeStyle = 'rgba(16,16,16,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 1024; i += 128) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
    }
    ctx.restore();

    // a few pencil scribbles
    drawScribbles(ctx, 1024, 1024, variant === 'floor' ? 6 : 10);

    // registration marks / stamps (subtle brutalist detail)
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = 'rgba(16,16,16,0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(54, 54, 170, 120);
    ctx.strokeRect(800, 850, 170, 120);
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

const texWallLight = createCollageTexture('wallLight');
const texWallAccent = createCollageTexture('wallAccent');
const texFloor = createCollageTexture('floor');

// Tune repeating scale per surface (collage should feel like large cutouts, not tiny tiles)
texWallLight.repeat.set(1, 1);
texWallAccent.repeat.set(1, 1);
texFloor.repeat.set(2, 2);

const matFloor = new THREE.MeshBasicMaterial({ map: texFloor });

const matWallClean = new THREE.MeshBasicMaterial({ map: texWallLight, side: THREE.DoubleSide });
const matRed = new THREE.MeshBasicMaterial({ map: texWallAccent, side: THREE.DoubleSide }); 
const matWhite = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
// Artwork backing plate (solid red) — used to give paintings thickness + pop
const matBackRed = new THREE.MeshBasicMaterial({ color: 0xd12a2a });
const matInvisible = new THREE.MeshBasicMaterial({ visible: false });

// 草图边缘线 (调整了线条透明度)
function createSketchEdges(geometry, color = 0x111111, opacity = 0.4) {
    const edgesGeo = new THREE.EdgesGeometry(geometry);
    return new THREE.LineSegments(edgesGeo, new THREE.LineBasicMaterial({
        color: color, transparent: true, opacity: opacity, depthWrite: false
    }));
}

// ==========================================
// 3. 构建房间
// ==========================================
const roomSize = 50;
const roomHeight = 12;
const wallDepth = 0.4; // 🧱 新增：定义墙体厚度为 0.4 米
const colliders = []; 

function createWall(w, h, x, z, rotY, baseMat) {
    // 将平面的 PlaneGeometry 改为有体积的 BoxGeometry
    const geo = new THREE.BoxGeometry(w, h, wallDepth);
    const wall = new THREE.Mesh(geo, baseMat);
    wall.position.set(x, h/2, z);
    wall.rotation.y = rotY;
    // 边缘线包围盒会自动适应 3D 长方体的所有边
    wall.add(createSketchEdges(geo, 0x111111, 0.2)); 
    scene.add(wall);
    // 碰撞检测数组中加入墙的厚度 (d)
    colliders.push({ x: x, z: z, w: w, d: wallDepth, rotY: rotY });
    return wall;
}

const floorGeo = new THREE.PlaneGeometry(roomSize, roomSize);
texFloor.repeat.set(roomSize / 14, roomSize / 14);

// 1. 地面
const floor = new THREE.Mesh(floorGeo, matFloor);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// 2. 天花板 (与地面镜像相对)
const ceiling = new THREE.Mesh(floorGeo, matFloor);
ceiling.rotation.x = Math.PI / 2; // 面朝下
ceiling.position.y = roomHeight; // 放置在房间最高处
scene.add(ceiling);

// 外墙
createWall(roomSize, roomHeight, 0, -roomSize/2, 0, matWallClean); 
createWall(roomSize, roomHeight, 0, roomSize/2, Math.PI, matWallClean); 
createWall(roomSize, roomHeight, -roomSize/2, 0, Math.PI/2, matWallClean); 
createWall(roomSize, roomHeight, roomSize/2, 0, -Math.PI/2, matWallClean);

// ==========================================
// 📺 动态电视屏幕 (CRT 打字机效果)
// ==========================================
let tvScreenObj = null;

function createTVScreen(x, y, z, rotY) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;
    scene.add(group);

    const frameGeo = new THREE.BoxGeometry(7, 4.5, 0.3);
    const frameMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    group.add(frame);

    const canvas = document.createElement('canvas');
    canvas.width = 512;  // 降低分辨率以提高性能
    canvas.height = 256;
    const ctx = canvas.getContext('2d', { alpha: false });  // 禁用alpha通道以提高性能
    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;  // 使用线性过滤以提高性能
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;  // 禁用mipmap生成以提高性能
    const screenMat = new THREE.MeshBasicMaterial({ map: texture });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.1), screenMat);
    screen.position.z = 0.16; 
    group.add(screen);

    // 下方指向左侧的线稿引导（更贴合极简线条风格）
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0.6, 0.15); arrowShape.lineTo(0.6, -0.15); arrowShape.lineTo(-0.2, -0.15);
    arrowShape.lineTo(-0.2, -0.4); arrowShape.lineTo(-0.8, 0); arrowShape.lineTo(-0.2, 0.4);
    arrowShape.lineTo(-0.2, 0.15); arrowShape.lineTo(0.6, 0.15);

    const arrowGuide = new THREE.Group();

    const outlinePts = arrowShape.getPoints(32);
    const outlineGeo = new THREE.BufferGeometry().setFromPoints([...outlinePts, outlinePts[0]]);
    const outlineMat = new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.9 });
    const outlineLine = new THREE.Line(outlineGeo, outlineMat);
    arrowGuide.add(outlineLine);

    // 红色虚线“指引线”，让箭头更像线稿标注而不是实心图标
    const guideGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0.9, 0, 0),
        new THREE.Vector3(-1.15, 0, 0)
    ]);
    const guideMat = new THREE.LineDashedMaterial({
        color: 0xd12a2a,
        dashSize: 0.18,
        gapSize: 0.12,
        transparent: true,
        opacity: 0.9
    });
    const guideLine = new THREE.Line(guideGeo, guideMat);
    guideLine.computeLineDistances();
    guideLine.position.y = -0.55;
    arrowGuide.add(guideLine);

    arrowGuide.position.set(0, -3.2, 0.21);
    group.add(arrowGuide);

    const lines = [
        "WANDERER, STEP INTO THE VOID,",
        "WHERE DIMENSIONS FOLD AND GRIDS ALIGN.",
        "SEEK THE NODES OF CRIMSON HUE,",
        "TO UNVEIL THE MATRIX BY DESIGN."
    ];

    let charIndex = 0; let lastTypeTime = 0; let isWaiting = false; let isComplete = false;
    const totalChars = lines.join('').length;
    const typeInterval = 0.08; // 增加打字间隔，减少更新频率
    const waitDuration = 3.0; // 减少等待时间

    group.userData.update = (time) => {
        // 线稿引导动画 - 使用更简单的计算
        arrowGuide.position.x = Math.sin(time * 2) * 0.1;

        // 如果已经完成且不在等待状态，跳过更新
        if (isComplete && !isWaiting) return;

        if (isWaiting) {
            if (time - lastTypeTime > waitDuration) { 
                charIndex = 0; 
                isWaiting = false; 
                isComplete = false;
                // 重置画布
                ctx.fillStyle = '#050505'; 
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                texture.needsUpdate = true;
            }
            return;
        }

        if (time - lastTypeTime > typeInterval) {
            lastTypeTime = time;
            charIndex++;
            if (charIndex > totalChars) {
                isWaiting = true;
                isComplete = true;
                return;
            }

            // 只在需要时重绘
            ctx.fillStyle = '#050505'; 
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // 简化扫描线效果 - 每8像素一条线
            ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
            for(let i = 0; i < canvas.height; i += 8) {
                ctx.fillRect(0, i, canvas.width, 1);
            }

            ctx.font = 'bold 20px "Courier New", monospace';
            ctx.fillStyle = '#00ff41'; 
            ctx.shadowColor = '#00ff41'; 
            ctx.shadowBlur = 4; // 减少阴影模糊以提高性能

            let currentCount = 0;
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                if (currentCount + line.length < charIndex) {
                    ctx.fillText(line, 30, 70 + i * 40);
                    currentCount += line.length;
                } else {
                    const drawChars = Math.max(0, charIndex - currentCount);
                    // 简化光标效果
                    const cursor = (Math.floor(time * 1.5) % 2 === 0) ? '_' : '';
                    ctx.fillText(line.substring(0, drawChars) + cursor, 30, 70 + i * 40);
                    break;
                }
            }
            texture.needsUpdate = true;
        }
    };
    return group;
}

// 电视机稍微向外突出，以适应新墙厚度 (Z从4.2移至4.35)
tvScreenObj = createTVScreen(1, 3.8, 4.35, 0);

// 连续无缝 U 型隔断墙
createWall(18, roomHeight, 1, 4, 0, matWallClean); 
createWall(18, roomHeight, -8, -5, Math.PI/2, matWallClean);
createWall(18, roomHeight, 10, -5, Math.PI/2, matRed);

// 微调墙面红色贴片的位置 (紧贴加厚后的墙面：x=-7.8 外侧)
const redCollage = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), matRed);
redCollage.position.set(-7.79, 4.5, -6); 
redCollage.rotation.y = Math.PI/2;
redCollage.add(createSketchEdges(new THREE.PlaneGeometry(8, 7), 0x111111, 0.5));
scene.add(redCollage);


// ==========================================
// 4. 数据与策展内容
// ==========================================
const artworks = [];

// 创建挂画，增加浮动的基础 Y 轴记录
function createPainting(id, x, y, z, rotY, w, h, buildFunc) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;
    group.userData.baseY = y; // 记录基础高度用于动画
    scene.add(group);

    // Keep artworks slightly off the wall so they never "embed" into it
    group.translateZ(0.08);

    // Give every painting a small thickness + red backing plate
    const backingDepth = 0.14;
    const backingGeo = new THREE.BoxGeometry(w + 0.26, h + 0.26, backingDepth);
    const backing = new THREE.Mesh(backingGeo, matBackRed);
    backing.add(createSketchEdges(backingGeo, 0x111111, 0.45));
    backing.position.z = backingDepth / 2;
    group.add(backing);

    // Content sits on the front face of the backing
    const faceZ = backingDepth + 0.015;
    const contentGroup = new THREE.Group();
    contentGroup.position.z = faceZ;
    group.add(contentGroup);

    const canvasGeo = new THREE.PlaneGeometry(w, h);
    const canvasMesh = new THREE.Mesh(canvasGeo, matWhite);
    canvasMesh.add(createSketchEdges(canvasGeo, 0x111111, 0.8));
    contentGroup.add(canvasMesh);

    buildFunc(contentGroup);

    // 交互提示框
    const frameGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(w + 0.6, h + 0.6));
    const interactFrame = new THREE.LineSegments(frameGeo, new THREE.LineDashedMaterial({color: 0xd12a2a, dashSize: 0.15, gapSize: 0.15}));
    interactFrame.computeLineDistances();
    interactFrame.position.z = faceZ + 0.06; 
    interactFrame.material.opacity = 0.3; // 默认半透明
    interactFrame.material.transparent = true;
    group.add(interactFrame);

    const hitbox = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), matInvisible);
    hitbox.position.z = faceZ + 0.03;
    hitbox.userData = { isArtwork: true, id: id, frame: interactFrame };
    group.add(hitbox);
    artworks.push(hitbox);

    return group;
}

// 创建 3D 浮空装置
function create3DArtPiece(id, x, y, z, buildFunc) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.userData.baseY = y;
    scene.add(group);

    buildFunc(group);

    const frameGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.5, 2.5));
    const interactFrame = new THREE.LineSegments(frameGeo, new THREE.LineDashedMaterial({color: 0xd12a2a, dashSize: 0.15, gapSize: 0.15}));
    interactFrame.computeLineDistances();
    interactFrame.position.z = 1.2; 
    interactFrame.material.opacity = 0.3;
    interactFrame.material.transparent = true;
    group.add(interactFrame);

    const hitbox = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), matInvisible);
    hitbox.userData = { isArtwork: true, id: id, frame: interactFrame };
    group.add(hitbox);
    artworks.push(hitbox);

    return group;
}

// 核心装置：居中于U型展区内部
const artAgentGroup = create3DArtPiece('agent_orchestration', 1, 3.5, -6, (group) => {
    const matDarkLine = new THREE.LineBasicMaterial({color: 0x222222});
    const box1 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.5, 1.5, 1.5)), matDarkLine);
    const box2 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.2, 1.2, 1.2)), matDarkLine);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), matRed);
    group.add(box1, box2, core);
    group.userData.customUpdate = (time) => {
        box1.rotation.y = time * 0.3; box1.rotation.x = time * 0.2;
        box2.rotation.y = -time * 0.4;
        core.rotation.x = time * 0.5; core.rotation.y = time * 0.5;
    };
});

// 左侧内墙：Vector RAG (向外偏移至 -7.78 以浮于厚墙表面)
const artVectorGroup = createPainting('vector_rag', -7.78, 4.5, 0.5, Math.PI/2, 3, 4, (group) => {
    const matBlackPlane = new THREE.MeshBasicMaterial({color: 0x111111});
    const circle = new THREE.Mesh(new THREE.CircleGeometry(0.8, 32), matBlackPlane);
    circle.position.set(-0.2, 0.5, 0.01);
    const triangle = new THREE.Mesh(new THREE.CircleGeometry(1.0, 3), matRed);
    triangle.position.set(0.4, -0.2, 0.02);
    triangle.rotation.z = Math.PI/6;
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2, 2)), new THREE.LineBasicMaterial({color: 0x555555}));
    lines.position.set(0, -0.8, 0.03);
    group.add(circle, triangle, lines);
});

// 右侧红墙：Urban Grid (向外偏移至 9.78)
const artUrbanGroup = createPainting('urban_grid', 9.78, 4.2, -1, -Math.PI/2, 5, 3.5, (group) => {
    const matDarkLine = new THREE.LineBasicMaterial({color: 0x111111, linewidth: 2});
    const gridGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(4, 2.5, 8, 5));
    const grid = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({color: 0xcccccc}));
    grid.position.z = 0.01;
    const pts = [];
    for(let i=0; i<12; i++) pts.push(new THREE.Vector3((Math.random()-0.5)*3.8, (Math.random()-0.5)*2.3, 0.02));
    const track = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), matDarkLine);
    group.add(grid, track);
});

// 正面墙壁内侧：Data Pipeline (向外偏移至 3.78)
const artDataPipeline = createPainting('data_pipeline', 1, 4.5, 3.78, Math.PI, 4, 2.5, (group) => {
    const pts1 = [], pts2 = [];
    for(let i=0; i<10; i++) pts1.push(new THREE.Vector3((Math.random()-0.5)*3.5, (Math.random()-0.5)*2, 0.02));
    for(let i=0; i<10; i++) pts2.push(new THREE.Vector3((Math.random()-0.5)*3.5, (Math.random()-0.5)*2, 0.02));
    const line1 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts1), new THREE.LineBasicMaterial({color: 0xd12a2a}));
    const line2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts2), new THREE.LineBasicMaterial({color: 0x444444}));
    group.add(line1, line2);
});

// 外部隐藏区域：参数化几何装置
const artGenDesign = create3DArtPiece('generative_design', -15, 4.5, -5, (group) => {
    const geo1 = new THREE.IcosahedronGeometry(1.4, 0);
    const mesh1 = new THREE.Mesh(geo1, matWhite);
    mesh1.add(createSketchEdges(geo1, 0x111111, 0.6));
    
    const geo2 = new THREE.OctahedronGeometry(0.8, 0);
    const mesh2 = new THREE.Mesh(geo2, matRed);
    mesh2.add(createSketchEdges(geo2, 0x111111, 0.8));
    
    group.add(mesh1, mesh2);
    group.userData.customUpdate = (time) => {
        mesh1.rotation.y = time * 0.15;
        mesh1.rotation.x = time * 0.1;
        mesh2.rotation.y = -time * 0.25;
    };
});

// ==========================================
// 📄 挂在墙上的 PDF 引导画作 (移至空间最深处)
// ==========================================
// 放置在空间底部的尽头厚墙外缘 (Z=-24.78)
const artPdfCover = createPainting('pdf_portfolio', 0, 4.5, -24.78, 0, 4.5, 3.2, (group) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 768;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0,0,1024,768);
    ctx.strokeStyle = '#d12a2a'; ctx.lineWidth = 12; ctx.strokeRect(40, 40, 944, 688);
    
    ctx.fillStyle = '#111111'; ctx.font = 'bold 80px "Space Grotesk", sans-serif';
    ctx.fillText('SELECTED WORKS', 80, 180);
    ctx.font = '50px "Space Grotesk", sans-serif';
    ctx.fillText('ALIEN ARCHITECTURE', 80, 260);
    
    ctx.fillStyle = '#444444'; ctx.font = '30px "Courier New", monospace';
    ctx.fillText('>> PORTFOLIO_ARCHIVE.PDF', 80, 450);
    ctx.fillText('>> 25 MB', 80, 500);

    ctx.fillStyle = '#d12a2a'; ctx.fillRect(40, 600, 944, 128);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 45px "Space Grotesk", sans-serif';
    ctx.fillText('CLICK TO OPEN PDF READER', 80, 680);

    const tex = new THREE.CanvasTexture(canvas);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 3.0), new THREE.MeshBasicMaterial({map: tex}));
    mesh.position.z = 0.02;
    group.add(mesh);
});

// ==========================================
// 🖼️ 重新排布的占位展品 (移至外围区域)
// ==========================================

// 占位展品 1：左侧隔断墙外侧 (偏移至 -8.22)
const artExp1 = createPainting('exp_placeholder_1', -8.22, 4.2, -3, -Math.PI/2, 4.5, 3.0, (group) => {
    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load('/my-portfolio/assets/textures/bytedance.png');
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.5), material);
    mesh.position.z = 0.03;
    
    const whiteBg = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    whiteBg.position.z = 0.01;
    
    group.add(whiteBg, mesh);
});

// 占位展品 2：右侧红墙外侧 (偏移至 10.22)
const artExp2 = createPainting('exp_placeholder_2', 10.22, 4.2, -3, Math.PI/2, 3, 4, (group) => {
    const rect = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.5), new THREE.MeshBasicMaterial({color: 0x111111}));
    rect.position.z = 0.01;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.2), new THREE.MeshBasicMaterial({color: 0xd12a2a}));
    line.position.set(0, -0.5, 0.02);
    group.add(rect, line);
});

// 占位展品 3：右侧红墙的内侧后半段 (偏移至 9.78)
const artExp3 = createPainting('exp_placeholder_3', 9.78, 4.5, -8, -Math.PI/2, 4, 3, (group) => {
    const grid = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(3, 2, 6, 4)), new THREE.LineBasicMaterial({color: 0x888888}));
    grid.position.z = 0.01;
    group.add(grid);
});

// ==========================================
// 🧱 新增：放置在空间【最外层墙壁】上的作品
// ==========================================

// 占位展品 4：房间最左侧边界外墙 (偏移至 -24.78)
const artExp4 = createPainting('exp_placeholder_4', -24.78, 4.5, 0, Math.PI/2, 4, 3, (group) => {
    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load('/my-portfolio/assets/textures/bilibili_logo.png');
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.0), material);
    mesh.position.z = 0.03;
    
    const whiteBg = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 3.1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    whiteBg.position.z = 0.01;
    whiteBg.add(createSketchEdges(new THREE.PlaneGeometry(4.3,3.1),0x111111,0.5));
    
    group.add(whiteBg, mesh);
});

// 占位展品 5：房间最右侧边界外墙 (偏移至 24.78)
const artExp5 = createPainting('exp_placeholder_5', 24.78, 4.5, 0, -Math.PI/2, 4, 3, (group) => {
    const rect1 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2), new THREE.MeshBasicMaterial({color: 0x111111}));
    rect1.position.set(-0.5, 0, 0.01);
    const rect2 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2), new THREE.MeshBasicMaterial({color: 0xcccccc}));
    rect2.position.set(0.5, -0.2, 0.01);
    group.add(rect1, rect2);
});

// 占位展品 6：出生点背后的外墙 (偏移至 24.78) —— 明信片信息
const artExp6 = createPainting('exp_placeholder_6', -6, 4.5, 24.78, Math.PI, 5, 3.5, (group) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');

    // 先做“衬底”，让明信片更醒目（不会靠墙色融合）
    ctx.fillStyle = '#f0ede6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 内层纸张 + 轻微投影
    ctx.save();
    ctx.shadowColor = 'rgba(16,16,16,0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#fbfaf6';
    ctx.fillRect(36, 36, canvas.width - 72, canvas.height - 72);
    ctx.restore();

    // 纸张噪点/纤维感（更集中在内层纸张）
    for (let i = 0; i < 2200; i++) {
        const x = 36 + Math.random() * (canvas.width - 72);
        const y = 36 + Math.random() * (canvas.height - 72);
        const a = Math.random() * 0.05;
        ctx.fillStyle = `rgba(17,17,17,${a})`;
        ctx.fillRect(x, y, 1, 1);
    }

    // 明信片边框
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 6;
    ctx.strokeRect(54, 54, 916, 660);

    // 上方标题条
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 44px "Space Grotesk", sans-serif';
    ctx.fillText('POSTCARD', 90, 140);
    ctx.fillStyle = '#d12a2a';
    ctx.fillRect(90, 160, 210, 8);

    // 右侧邮编/邮票框
    ctx.strokeStyle = '#d12a2a';
    ctx.lineWidth = 5;
    ctx.strokeRect(760, 96, 170, 210);
    ctx.strokeStyle = '#111111';
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 3;
    ctx.strokeRect(780, 116, 130, 170);
    ctx.setLineDash([]);

    // 中线分割（明信片背面排版）
    ctx.strokeStyle = 'rgba(17,17,17,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(540, 220);
    ctx.lineTo(540, 670);
    ctx.stroke();

    // 左侧：信息内容
    const lines = [
        '姓名：张艺献',
        '生日：2002.02.09',
        '电话：19802874012',
        '邮箱：19802874012@163.com',
        '学校：同济大学',
        '专业：建筑学',
        '学院：建筑与城市规划专业'
    ];
    ctx.fillStyle = '#111111';
    ctx.font = '600 34px "Space Grotesk", sans-serif';
    ctx.fillText('FROM', 90, 240);
    ctx.font = '28px "Courier New", monospace';
    ctx.fillStyle = 'rgba(17,17,17,0.85)';
    let y = 300;
    for (const s of lines) {
        ctx.fillText(s, 90, y);
        y += 52;
    }

    // 右侧：地址线条（留白更像明信片）
    ctx.strokeStyle = 'rgba(17,17,17,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
        const yy = 300 + i * 60;
        ctx.beginPath();
        ctx.moveTo(585, yy);
        ctx.lineTo(930, yy);
        ctx.stroke();
    }
    ctx.fillStyle = 'rgba(17,17,17,0.55)';
    ctx.font = '24px "Courier New", monospace';
    ctx.fillText('TO:', 585, 260);

    // 底部印章感的小字
    ctx.fillStyle = 'rgba(209,42,42,0.9)';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillText('PERSONAL INFO / UPDATED', 90, 690);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const postcard = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 3.2),
        new THREE.MeshBasicMaterial({ map: tex })
    );
    postcard.position.z = 0.02;
    group.add(postcard);
});

const allArtworks = [
    artAgentGroup, artVectorGroup, artUrbanGroup, artDataPipeline, artGenDesign, 
    artPdfCover, artExp1, artExp2, artExp3, artExp4, artExp5, artExp6
];

// 统一处理展品的闲置悬浮动画 (Idle Floating)
allArtworks.forEach(art => {
    // 给每个展品分配一个随机的相位，让它们上下浮动不同步，显得更自然
    art.userData.floatOffset = Math.random() * Math.PI * 2; 
    
    // 【修复报错的关键代码】：将普通 function 替换为箭头函数 () => {} 
    // 以确保内部可以直接访问外部循环作用域中的 `art` 变量，避免 this 指向错乱
    art.userData.update = (time) => {
        // 上下微幅浮动
        art.position.y = art.userData.baseY + Math.sin(time * 1.5 + art.userData.floatOffset) * 0.08;
        // 执行各自特有的动画（如果有的）
        if (art.userData.customUpdate) art.userData.customUpdate(time);
    };
});


// ==========================================
// 5. 控制器与交互 UI
// ==========================================
const controls = new PointerLockControls(camera, document.body);
const blocker = document.getElementById('blocker');
const instructions = document.getElementById('instructions');

instructions.addEventListener('click', () => controls.lock());

controls.addEventListener('lock', () => {
    // 平滑淡出遮罩层，而不是瞬间消失
    blocker.style.opacity = '0';
    setTimeout(() => { blocker.style.display = 'none'; }, 500);
});

controls.addEventListener('unlock', () => {
    // If any modal/card is visible, do not show the blocker
    if (!infoCard.classList.contains('visible') && !pdfModal.classList.contains('visible')) {
        blocker.style.display = 'flex';
        // 强制重绘以触发 transition
        requestAnimationFrame(() => { blocker.style.opacity = '1'; });
    }
});
scene.add(controls.object);

let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false;
const velocity = new THREE.Vector3();
let prevTime = performance.now();
let walkTime = 0; // 用于计算脚步频率的累加器

document.addEventListener('keydown', (e) => {
    switch (e.code) { case 'KeyW': case 'ArrowUp': moveForward = true; break; case 'KeyA': case 'ArrowLeft': moveLeft = true; break; case 'KeyS': case 'ArrowDown': moveBackward = true; break; case 'KeyD': case 'ArrowRight': moveRight = true; break; }
});
document.addEventListener('keyup', (e) => {
    switch (e.code) { case 'KeyW': case 'ArrowUp': moveForward = false; break; case 'KeyA': case 'ArrowLeft': moveLeft = false; break; case 'KeyS': case 'ArrowDown': moveBackward = false; break; case 'KeyD': case 'ArrowRight': moveRight = false; break; }
});

function checkCollision(x, z) {
    const limit = roomSize / 2 - 0.5;
    if (x < -limit || x > limit || z < -limit || z > limit) return true;
    const playerRadius = 0.8; 
    for (let wall of colliders) {
        const dx = x - wall.x, dz = z - wall.z;
        const localX = dx * Math.cos(-wall.rotY) - dz * Math.sin(-wall.rotY);
        const localZ = dx * Math.sin(-wall.rotY) + dz * Math.cos(-wall.rotY);
        if (Math.abs(localZ) < playerRadius && Math.abs(localX) < wall.w/2 + playerRadius) return true;
    }
    return false;
}

// ==========================================
// 6. 射线检测与呼吸态提示框
// ==========================================
const raycaster = new THREE.Raycaster();
const centerPoint = new THREE.Vector2(0, 0);
const crosshair = document.getElementById('crosshair');
const prompt = document.getElementById('interaction-prompt');
let currentTarget = null; // 改为保存当前命中的完整对象信息

function checkIntersections() {
    if (!controls.isLocked) return;
    raycaster.setFromCamera(centerPoint, camera);
    const intersects = raycaster.intersectObjects(artworks);
    
    if (intersects.length > 0 && intersects[0].distance < 8) { 
        const hitObj = intersects[0].object;
        if (currentTarget !== hitObj) {
            // 如果之前有选中的，恢复其状态
            if (currentTarget && currentTarget.userData.frame) {
                currentTarget.userData.frame.material.opacity = 0.3;
            }
            currentTarget = hitObj;
            crosshair.classList.add('active');
            prompt.classList.add('show');
            // 目标画框变亮
            if (currentTarget.userData.frame) {
                currentTarget.userData.frame.material.opacity = 1.0;
            }
        }
    } else {
        if (currentTarget !== null) {
            if (currentTarget.userData.frame) {
                currentTarget.userData.frame.material.opacity = 0.3;
            }
            currentTarget = null;
            crosshair.classList.remove('active');
            prompt.classList.remove('show');
        }
    }
}

// ==========================================
// 7. UI 逻辑 (基于数据驱动)
// ==========================================
const infoCard = document.getElementById('info-card');
const infoTitle = document.getElementById('info-title');
const infoDesc = document.getElementById('info-description');
const infoTags = document.getElementById('info-tags');
const infoMetrics = document.getElementById('info-metrics');
const closeBtn = document.getElementById('close-btn');

// PDF 模态框相关
const pdfModal = document.getElementById('pdf-modal');
const closePdfBtn = document.getElementById('close-pdf-btn');
const pdfFrame = document.getElementById('pdf-frame');

document.addEventListener('mousedown', () => {
    if (controls.isLocked && currentTarget !== null) {
        const id = currentTarget.userData.id;
        controls.unlock(); 
        if (id === 'pdf_portfolio') {
            openPdfModal();
        } else {
            showProjectDetails(id);
        }
    }
});

function showProjectDetails(id) {
    const data = projectData[id];
    infoTitle.textContent = data.title;
    infoDesc.textContent = data.description;
    
    infoTags.innerHTML = '';
    data.tags.forEach(tag => {
        const el = document.createElement('span'); el.className = 'tag'; el.textContent = tag;
        infoTags.appendChild(el);
    });

    infoMetrics.innerHTML = '';
    data.metrics.forEach(m => {
        const li = document.createElement('li'); li.textContent = m;
        infoMetrics.appendChild(li);
    });

    infoCard.classList.remove('fun-mode');
    if (id === 'data_pipeline') {
        infoCard.classList.add('fun-mode');
        infoTags.style.display = 'none';
        infoMetrics.style.display = 'none';
        document.getElementById('info-metrics-title').style.display = 'none';
    } else {
        infoTags.style.display = 'block';
        infoMetrics.style.display = 'block';
        document.getElementById('info-metrics-title').style.display = 'block';
    }

    crosshair.style.opacity = '0'; 
    prompt.classList.remove('show');
    infoCard.classList.add('visible');
}

function openPdfModal() {
    crosshair.style.opacity = '0';
    prompt.classList.remove('show');
    if (pdfFrame) pdfFrame.src = encodeURI('/my-portfolio/assets/zyx纯图作品集.pdf');
    pdfModal.classList.add('visible');
}

closeBtn.addEventListener('click', () => {
    infoCard.classList.remove('visible'); 
    crosshair.style.opacity = '0.7';
    controls.lock();
});

closePdfBtn.addEventListener('click', () => {
    pdfModal.classList.remove('visible');
    crosshair.style.opacity = '0.7';
    controls.lock();
});

// ==========================================
// 8. 渲染循环与动效计算
// ==========================================
const clock = new THREE.Clock();

// 复用向量对象，避免每帧创建新对象
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveVector = new THREE.Vector3();
const _tempVec = new THREE.Vector3(0, 1, 0);

function animate() {
    requestAnimationFrame(animate);
    const time = performance.now();
    const elapsed = clock.getElapsedTime();

    // 更新所有展品的微弱悬浮与旋转
    allArtworks.forEach(art => art.userData.update(elapsed));
    
    // 更新电视屏幕和箭头动画
    if (tvScreenObj && tvScreenObj.userData.update) {
        tvScreenObj.userData.update(elapsed);
    }

    // 如果处于交互激活状态，让虚线框呈现呼吸效果（降低更新频率）
    if (currentTarget && currentTarget.userData.frame) {
        currentTarget.userData.frame.material.opacity = 0.6 + Math.sin(elapsed * 3) * 0.4;
    }

    if (controls.isLocked) {
        const delta = Math.min((time - prevTime) / 1000, 0.1); // 限制最大delta防止卡顿后跳变
        
        velocity.x -= velocity.x * 10.0 * delta;
        velocity.z -= velocity.z * 10.0 * delta;

        const cameraObj = controls.object;
        
        // 使用复用的向量对象
        cameraObj.getWorldDirection(_forward);
        _forward.y = 0; 
        _forward.normalize();
        _right.crossVectors(_forward, _tempVec);

        _moveVector.set(0, 0, 0);
        if (moveForward) _moveVector.add(_forward);
        if (moveBackward) _moveVector.sub(_forward);
        if (moveLeft) _moveVector.sub(_right);
        if (moveRight) _moveVector.add(_right);

        let isMoving = false;
        const speed = 8.5;
        if (_moveVector.lengthSq() > 0) { // 使用 lengthSq 避免开方运算
            _moveVector.normalize();
            velocity.x = _moveVector.x * speed;
            velocity.z = _moveVector.z * speed;
            isMoving = true;
        }

        // --- 模拟真实步行的头部沉浮 (Head Bobbing) ---
        if (isMoving) {
            walkTime += delta * speed * 1.5;
            cameraObj.position.y = baseCameraY + Math.sin(walkTime) * 0.06;
        } else {
            walkTime = 0;
            cameraObj.position.y += (baseCameraY - cameraObj.position.y) * 0.1;
        }

        const oldX = cameraObj.position.x;
        const oldZ = cameraObj.position.z;

        cameraObj.position.x += velocity.x * delta;
        if(checkCollision(cameraObj.position.x, cameraObj.position.z)) {
            cameraObj.position.x = oldX; velocity.x = 0;
        }

        cameraObj.position.z += velocity.z * delta;
        if(checkCollision(cameraObj.position.x, cameraObj.position.z)) {
            cameraObj.position.z = oldZ; velocity.z = 0;
        }
    }

    prevTime = time;
    checkIntersections();
    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();