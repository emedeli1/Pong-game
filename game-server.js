'use strict';

// ------------------------------------------------------------------------------------------------------------------
// SERVIDOR DE JUEGO: Servidor Web
// ------------------------------------------------------------------------------------------------------------------

//Incluimos las bibliotecas
const express = require('express');
const app = express();
const server = require('http').createServer(app);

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

// ------------------------------------------------------------------------------------------------------------------
// Inicialización del servidor de Juego: Servidor Web
// ------------------------------------------------------------------------------------------------------------------

function init() {
    initWebServer();
}

//Punto de entrada al servidor
init();

