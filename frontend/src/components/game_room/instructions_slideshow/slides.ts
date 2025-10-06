import type { InstructionSlide } from './instructions_slideshow';

// Default slides; images are expected under public/images/instructions/
export const defaultInstructionSlides: InstructionSlide[] = [
    {
        imageSrc: '/images/instructions/step1.png',
        text: 'En el tablero vas a ver una grilla con 16 cartas.',
        alt: 'Tablero con 16 cartas'
    },
    {
        imageSrc: '/images/instructions/step2.png',
        text: 'Un jugador va a ser elegido como maestro de juego.',
        alt: 'Elección del maestro de juego'
    },
    {
        imageSrc: '/images/instructions/step3.png',
        text: 'Al maestro se le va a revelar una carta objetivo secreta.',
        alt: 'Carta objetivo secreta para el maestro'
    },
    {
        imageSrc: '/images/instructions/step4.png',
        text: 'En cada ronda, el maestro va a elegir una de dos pistas.',
        alt: 'Selección de pistas por el maestro'
    },
    {
        imageSrc: '/images/instructions/step5.png',
        text: 'Los demás jugadores eliminan cartas incorrectas, discuten y votan.',
        alt: 'Jugadores discuten y eliminan cartas'
    },
    {
        imageSrc: '/images/instructions/step6.png',
        text: 'Ganan si al terminar las 5 rondas solo queda la carta correcta.',
        alt: 'Victoria al quedar una carta correcta'
    }
];


