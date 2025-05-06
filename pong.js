'use strict'

// Constantes básicas del juego
const FRAME_PER_SECOND = 50;

const NUM_BALLS = 5;

const BG_COLOR = 'BLACK';

const FONT_COLOR = 'GREEN';
const FONT_SCORE_COLOR = 'WHITE';
const FONT_GAME_OVER_COLOR = 'BLUE';
const FONT_FAMILY = 'impact';
const FONT_SIZE = '45px';

const NET_COLOR = 'WHITE';
const NET_WIDTH = 4;
const NET_HEIGHT = 10;
const NET_PADDING = 15;

const PADDLE_RIGHT_COLOR = 'WHITE';
const PADDLE_LEFT_COLOR = 'RED';
const PADDLE_WIDTH = 20;
const PADDLE_HEIGHT = 100;

const BALL_COLOR = 'WHITE';
const BALL_RADIUS = 10;
const BALL_DELTA_VELOCITY = 0.5;
const BALL_VELOCITY = 5;

const gameStateEnum = {
    SYNC: 0,
    PLAY: 1,
    PAUSE: 2,
    END: 3,
};

// --------------------------------------------------------------------------------------------------------------------------
// MOTOR GRÁFICO (GRAPHICS ENGINE)
// --------------------------------------------------------------------------------------------------------------------------

// Recuperamos el canvas
const cvs = document.getElementById('pong_canvas');
const ctx = cvs.getContext('2d');

// LAYER 0: BASIC CANVAS DRAW HELPERS ---------------------------------------------------------------------------------------

function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

function drawCircle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.closePath();
    ctx.fill();
}

function drawText(text, x, y, color = FONT_COLOR, fontsize = FONT_SIZE, fontFamily = FONT_FAMILY) {
    ctx.fillStyle = color;
    ctx.font = `${fontsize} ${fontFamily}`;
    ctx.fillText(text, x, y);
}

//LAYER 1: BASIC PONG HELPERS ------------------------------------------------------------------------------------------------

function clearCanvas() {
    drawRect(0,0, CANVAS_WIDTH, CANVAS_HEIGHT, BG_COLOR);
}

function drawNet() {
    const net = {
        x: CANVAS_WIDTH/2 - NET_WIDTH/2,
        y: 0,
        width: NET_WIDTH,
        height: NET_HEIGHT,
        padding: NET_PADDING,
        color: NET_COLOR
    };

    for(let i=0; i<=CANVAS_HEIGHT; i+=net.padding) {
        drawRect(net.x, net.y+i, net.width, net.height, net.color);
    }
}

function drawBoard() {
    clearCanvas();
    drawNet();
}

function drawScore(players) {
    for(let id in players) {
        drawText(
            players[id].score,
            (players[id].x === 0 ? 1 : 3) * CANVAS_WIDTH/4,
            CANVAS_HEIGHT/5,
            FONT_SCORE_COLOR,
        );
    };
}

function drawPaddle(paddle) {
    drawRect(paddle.x, paddle.y, paddle.width, paddle.height, paddle.color);

}

function drawBall(ball) {
    drawCircle(ball.x, ball.y, ball.radius, ball.color);
}

// --------------------------------------------------------------------------------------------------------------
// MOTOR DE JUEGO
// --------------------------------------------------------------------------------------------------------------

// Manejador de eventos del ratón (handle del ratón) ------------------------------------------------------------

function initPaddleMovement() {
    cvs.addEventListener('mousemove', (event)=>{
        if (gameState !== gameStateEnum.PLAY) return;

        const localPlayer = getPlayer(0);
        const rect = cvs.getBoundingClientRect();

        localPlayer.y = event.clientY - (localPlayer.height/2) - rect.top;
    });
}


const CANVAS_WIDTH = cvs.width;
const  CANVAS_HEIGHT = cvs.height;

//GENERIC HELPERS -----------------------------------------------------------------------------------------------


function getRandomDirection() {
    return Math.floor(Math.random()*2) === 0 ? -1 : 1;
}

function getPlayer(index) {
    return players[index];
}

// OBJETOS DEL JUEGO --------------------------------------------------------------------------------------------

//Declaramos los objetos del juego
let gameState = gameStateEnum.SYNC;
let players = {};
let ball = {};

//Inicializamos los objetos del juego
function initGamesObjects() {
    players[0] = {
        x: 0,
        y: CANVAS_HEIGHT/2 - PADDLE_HEIGHT/2,
        width: PADDLE_WIDTH,
        height: PADDLE_HEIGHT,
        color: PADDLE_LEFT_COLOR,
        score: 0,
    };
    
    players[1] = {
        x: CANVAS_WIDTH - PADDLE_WIDTH,
        y: CANVAS_HEIGHT/2 - PADDLE_HEIGHT/2,
        width: PADDLE_WIDTH,
        height: PADDLE_HEIGHT,
        color: PADDLE_RIGHT_COLOR,
        score: 0,
    };

    newBall(true);
}

function newBall( init = false) {
    
    //Si la pelota ya esta definida (un tanto), cambiamos de sentido en el eje X
    const directionX = init ? getRandomDirection() : (ball.velocityX > 0 ? -1 : 1); 

    ball = {
        x: CANVAS_WIDTH/2,
        y: CANVAS_HEIGHT/2,
        radius: BALL_RADIUS,
        speed: BALL_VELOCITY,
        velocityX: BALL_VELOCITY * directionX,
        velocityY: BALL_VELOCITY * getRandomDirection(),
        color: BALL_COLOR,
    };
}

// BUCLE DE JUEGO --------------------------------------------------------------------------------------------------

// UPDATE HELPERS --------------------------------------------------------------------------------------------------

function collision(b, p) {
    // Calculamos el collider de la pelota (hitbox)
    b.top = b.y - b.radius;
    b.bottom = b.y + b.radius;
    b.left = b.x - b.radius;
    b.right = b.x + b.radius;

    //Calculamos el hitbox de la pala
    p.top = p.y;
    p.bottom = p.y + p.height;
    p.left = p.x;
    p.right = p.x + p.width;

    return b.right > p.left && 
            b.left < p.right &&
            b.bottom > p.top &&
            b.top < p.bottom;
}

// IA del juego
const COMPUTER_LEVEL = 0.1;

function updateNPC() {
    const npc = getPlayer(1);

    npc.y += (ball.y - (npc.y + npc.height/2))* COMPUTER_LEVEL;
}

function update() {
    //Si no estamos en modo play, saltamos la actualizacion
    if (gameState !== gameStateEnum.PLAY) return;

    //Actualizamos posicion de la pelota
    ball.x += ball.velocityX;
    ball.y += ball.velocityY;

    //Actualizamos IA
    updateNPC();

    //Si la pelota golpea los laterales del campo... rebotará...
    const ballBottom = ball.y + ball.radius;
    const ballTop = ball.y - ball.radius;

    if(ballBottom > CANVAS_HEIGHT){
        ball.y = CANVAS_HEIGHT - ball.radius;
        ball.velocityY = -ball.velocityY;
    } else if(ballTop < 0){
        ball.y = ball.radius;
        ball.velocityY = -ball.velocityY;
    }

    // Si la pala golpea la pelota
    let whatPlayer = (ball.x < CANVAS_WIDTH/2) ? getPlayer(0) : getPlayer(1);

    if (collision(ball, whatPlayer)) {
        //Calculamos en qué punto (pixel) de la pala ha solisionado: [-p.height/2, p.height/2]
        let collidePoint = ball.y - (whatPlayer.y + whatPlayer.height/2);

        // Normalizamos el punto de colisión: [-1, 1]
        collidePoint /= (whatPlayer.height/2);

        //Calculamso el ángulo de rebote (en radianes): [-PI/4, PI/4]
        const angleRad = collidePoint * Math.PI/4;

        const directionX = (ball.x<CANVAS_WIDTH/2) ? 1 : -1;

        // Calculamos la velocidad (speed) de la pelota en los ejes X e Y
        ball.velocityX = ball.speed * Math.cos(angleRad) * directionX;
        ball.velocityY = ball.speed * Math.sin(angleRad);

        //Incrementamos la velocidad de la pelota cada vez que golpea la pala
        ball.speed += BALL_DELTA_VELOCITY;
    }

    // Si la pelota se sale por alguno de los laterales... tanto
    const ballLeft = ball.x - ball.radius;
    const ballRight = ball.x + ball.radius;

    if (ballLeft < 0) {
        console.log('Tanto para el jugador de la derecha!!!!');
        getPlayer(1).score++;
        newBall();
    } else if (ballRight > CANVAS_WIDTH) {
        console.log('Tanto para el jugador de la izquierda!!!!');
        getPlayer(0).score++;
        newBall();
    }

}

function render() {
    if(gameState===gameStateEnum.PAUSE) {
        drawText('PAUSA', CANVAS_WIDTH/4, CANVAS_HEIGHT/2);
        return;
    }

    if(gameState===gameStateEnum.SYNC) {
        drawText('Esperando rival...', CANVAS_WIDTH/4, CANVAS_HEIGHT/2);
        return;
    }

    if(gameState===gameStateEnum.PLAY) {
        drawBoard();
        drawScore(players);
        for (let id in [0, 1]) {
            drawPaddle(getPlayer(id));
        }
        drawBall(ball);
    }

    if(gameState===gameStateEnum.END) {
        drawBoard();
        drawScore(players);
        for (let id in [0, 1]) {
            drawPaddle(getPlayer(id));
        }
        drawText('GAME OVER', CANVAS_WIDTH/3, CANVAS_HEIGHT/2);
    }

}

function next() {
    //Si ha terminado la partida
    if (gameState===gameStateEnum.END) {
        console.log('Game over');
        stopGameLoop();
        return;
    }

    //Si ha ganado alguien
    if((getPlayer(0).score>=NUM_BALLS) || (getPlayer(1).score>=NUM_BALLS)) {
        gameState = gameStateEnum.END;
    }
}

// Helpers para gestionar el bucle del juego
let gameLoopId; // identificador del bucle del juego

function gameLoop(){
    update();
    render();
    next();
}

function initGameLoop() {
    gameLoopId = setInterval(gameLoop, 1000/FRAME_PER_SECOND);
    gameState = gameStateEnum.PLAY;
}

function stopGameLoop(){
    clearInterval(gameLoopId);
}

// ------------------------------------------------------------------------------------------------------------
// Inicialización del Motor de Juego
// ------------------------------------------------------------------------------------------------------------

function init() {
    initGamesObjects();
    drawBoard();
    initPaddleMovement();
    initGameLoop();
}

// Punto de entrada
init();