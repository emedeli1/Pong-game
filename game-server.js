'use strict';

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
const PADDLE_LEFT_COLOR = 'WHITE';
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


// ------------------------------------------------------------------------------------------------------------------
// SERVIDOR DE JUEGO: Servidor Web + Servidor Websoocket (Motor de red)
// ------------------------------------------------------------------------------------------------------------------

//Incluimos las bibliotecas
const express = require('express');
const app = express();
const server = require('http').createServer(app);
const io = require('socket.io')(server);

const port = process.env.PORT || 3000;

// Servidor web ----------------------------------------------------------------------------------------------------

// Iniciamos un servidor HTTP para proporcionar la interfaz de juego
function initWebServer() {
    // Configuramos la carpeta pública
    app.use(express.static(__dirname + '/public'));

    // Indicar la página por defecto
    app.get('/', (req, res)=>{
        res.sendFile(__dirname + '/index.html');
    });

    //Lanzamos el Servidor Web
    server.listen(port, ()=>{
        console.log(`Game Server running on port ${port}`);
    });
}

//Servidor Websocket (Motor de red) -----------------------------------------------------------------------------

//Inicializamos el servidor de websockets sobre el servidor HTTP
function initNetworkEngine() {
    //Definimos la interacción con el motor de juego (con la interfaz de juego)

    io.on('connection', (socket)=>{
        console.log(`Nuevo jugador que quiere entrar: ${socket.id}`);

        socket.on('new player', ()=>{
            // Calculamos el número de jugadores que hay a partir del objeto players
            const numberOfPlayers = Object.keys(players).length;

            // Atendemos el evento
            onNewPlayer(socket, numberOfPlayers);
        });

        socket.on('move player', (data)=>{
            let player = players[socket.id];
            player.y = data;
        });
    });
}

function sendStatus() {
    io.emit('state', { players, ball, gameState }); 
}


// --------------------------------------------------------------------------------------------------------------
// MOTOR DE RED (NETWORK ENGINE)
// --------------------------------------------------------------------------------------------------------------

const CANVAS_WIDTH = 600;
const  CANVAS_HEIGHT = 400;


//GENERIC HELPERS -----------------------------------------------------------------------------------------------

function getRandomDirection() {
    return Math.floor(Math.random()*2) === 0 ? -1 : 1;
}

function getPlayer(index) {
    return Object.values(players).find(player => 
        (index===0 && player.x===0) || (index!==0 && player.x!==0)
    );
}

// OBJETOS DEL JUEGO --------------------------------------------------------------------------------------------

//Declaramos los objetos del juego
let gameState = gameStateEnum.SYNC;
let players = {};
let ball = {};

//Inicializamos los objetos del juego
function onNewPlayer(socket, numberOfPlayers) {

    if(numberOfPlayers===0) {
        players[socket.id] = {
            x: 0,
            y: CANVAS_HEIGHT/2 - PADDLE_HEIGHT/2,
            width: PADDLE_WIDTH,
            height: PADDLE_HEIGHT,
            color: PADDLE_LEFT_COLOR,
            score: 0,
        };
        console.log(`Dando de alta al jugador A con índice ${numberOfPlayers}:${socket.id}`);

    }

    if(numberOfPlayers===1) {
        players[socket.id] = {
            x: CANVAS_WIDTH - PADDLE_WIDTH,
            y: CANVAS_HEIGHT/2 - PADDLE_HEIGHT/2,
            width: PADDLE_WIDTH,
            height: PADDLE_HEIGHT,
            color: PADDLE_RIGHT_COLOR,
            score: 0,
        };
        console.log(`Dando de alta al jugador A con índice ${numberOfPlayers}:${socket.id}`);
        console.log(`Ya hay 2 jugadores...`);

        console.log('Generando una pelota nueva...');
        newBall(true);

        console.log('Iniciando el bucle de juego');
        initGameLoop();
        
    }

    if(numberOfPlayers>=2) {
        console.log('Demasiados jugadores. Espere su turno');
        socket.disconnect();
    }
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
//const COMPUTER_LEVEL = 0.1;

//function updateNPC() {
//    const npc = getPlayer(1);
//
//    npc.y += (ball.y - (npc.y + npc.height/2))* COMPUTER_LEVEL;
//}

function update() {
    //Si no estamos en modo play, saltamos la actualizacion
    if (gameState !== gameStateEnum.PLAY) return;

    //Actualizamos posicion de la pelota
    ball.x += ball.velocityX;
    ball.y += ball.velocityY;

    //Actualizamos IA
    //updateNPC();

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

    sendStatus();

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
        sendStatus()
;    }
}

// Helpers para gestionar el bucle del juego
let gameLoopId; // identificador del bucle del juego

function gameLoop(){
    update();
    next();
}

function initGameLoop() {
    gameLoopId = setInterval(gameLoop, 1000/FRAME_PER_SECOND);
    gameState = gameStateEnum.PLAY;
    sendStatus();
}

function stopGameLoop(){
    clearInterval(gameLoopId);
}


// ------------------------------------------------------------------------------------------------------------------
// Inicialización del servidor de Juego: Servidor Web + Servidor WebSockets (Motor de Red)
// ------------------------------------------------------------------------------------------------------------------

function init() {
    initWebServer();
    initNetworkEngine();
}

//Punto de entrada al servidor
init();

