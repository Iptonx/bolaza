# Bolaza

Una bola de lana rueda por el barrio y **todo lo que toca se le pega**. Empieza midiendo medio metro, entre chapitas y limones, y tiene 3 minutos para crecer hasta tragarse el cerro.

Juego 3D para el navegador, hecho con [Three.js](https://threejs.org) y colores de afiche chicha.

**[▶ Jugar ahora](https://iptonx.github.io/bolaza/)** (en computadora o celular, sin instalar nada)

![Pantalla de inicio de Bolaza](docs/inicio.jpg)

## Así va creciendo

| Plaza: chapitas, limones y ajíes | Calle: sillas, perros y señoras |
| --- | --- |
| ![La bola pequeña en la plaza](docs/plaza.jpg) | ![La bola junto a la pista, con postes y banderines](docs/calle.jpg) |
| **Barrio: postes, ticos y combis** | **Ciudad: huacas, edificios e iglesias** |
| ![La bola mediana entre las casas](docs/barrio.jpg) | ![La bola gigante con edificios pegados](docs/gigante.jpg) |

Al final sale un afiche con tu tamaño y lo más grande que te llevaste:

![Afiche final con el tamaño de la bola](docs/final.jpg)

## Cómo se juega

Solo se pegan las cosas más chicas que tú; con las grandes rebotas. El letrero de arriba avisa qué te cabe.

| Acción | Computadora | Celular |
| --- | --- | --- |
| Rodar | Flechas o `W` `A` `S` `D`, o mantener presionado el mouse | Arrastrar el dedo |
| Pausa | `Esc` o `P` | Botón Pausa |
| Música | Botón Música (los efectos siguen sonando) | Igual |

## Probarlo

Necesitas [Node.js](https://nodejs.org).

```bash
npm install
npm run dev     # http://localhost:5203
npm run build   # deja todo el juego en dist/index.html
```

`dist/index.html` es un solo archivo: se abre con doble clic y funciona sin internet.

## Por dentro

- **Sin modelos ni audios descargados:** todo se arma con código, desde la llama hasta la cumbia.
- **La lana es un shader:** madejas cruzadas, hebras torcidas y pelusa.
- **Un barrio distinto en cada partida:** las manzanas, los carros y la gente se reparten al azar.
- **Pensado para PC modestas:** solo dibuja lo que está a la vista y baja la resolución si va lento.

| Archivo | Qué tiene |
| --- | --- |
| `src/main.js` | Mapa, choques, cámara y controles |
| `src/cosas.js` | Modelos de todo lo que se pega y los letreros |
| `src/lana.js` | La bola de lana |
| `src/musica.js` | Música y efectos |

## Ramas

- `main`: lo que ya está listo para jugar.
- `develop`: donde se junta lo próximo.
- `feat/...`, `fix/...`, `docs/...`: un cambio por rama, que entra a `develop` con un pull request.

## Otras webs de la serie

[Mini planeta](https://github.com/Iptonx/mini-planeta) · [Vuelo de papel](https://github.com/Iptonx/vuelo-de-papel) · [Sombra secreta](https://github.com/Iptonx/sombra-secreta) · [Tumbatodo](https://github.com/Iptonx/tumbatodo)
