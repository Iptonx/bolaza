# Bolaza

Juego 3D hecho con [Three.js](https://threejs.org): una bola de lana rueda por el barrio, se le pega todo lo que toca y tiene 3 minutos para crecer hasta tragarse el cerro.

## Jugar

Flechas o WASD, mantener presionado el mouse para dirigir, o arrastrar el dedo en el celular. `Esc` pausa.

## Desarrollo

```bash
npm install
npm run dev     # http://localhost:5203
npm run build   # deja todo el juego en dist/index.html, que abre sin internet
```

| Archivo | Qué tiene |
| --- | --- |
| `src/main.js` | Juego: mapa, choques, cámara, controles |
| `src/cosas.js` | Modelos de todo lo que se pega y los letreros |
| `src/lana.js` | La bola de lana |
| `src/musica.js` | La cumbia, generada con código |

## Ramas

- `main`: versiones publicadas, cada una con su etiqueta (`v1.0.0`, ...).
- `develop`: donde se junta lo que irá en la próxima versión.
- `feat/...`, `fix/...`: un cambio por rama, que entra a `develop` con un pull request.
