import type { InstructionSlide } from "./instructions_slideshow";

// Default slides; images are expected under public/images/instructions/
export const defaultInstructionSlides: InstructionSlide[] = [
    {
        imageSrc: "/images/game-instructions/1.png",
        text: "En el tablero vas a ver una grilla con 16 cartas.",
        alt: "Tablero con 16 cartas"
    },
    {
        imageSrc: "/images/game-instructions/2.png",
        text: "Un jugador va a ser elegido como maestro de juego y se le revela una carta objetivo secreta.",
        alt: "Elección del maestro de juego"
    },
    {
        imageSrc: "/images/game-instructions/3.png",
        text: "En cada ronda, el maestro va a elegir una de dos pistas.",
        alt: "Selección de pistas por el maestro"
    },
    {
        imageSrc: "/images/game-instructions/4.png",
        text: "Los demás jugadores eliminan cartas incorrectas, discuten y votan.",
        alt: "Jugadores discuten y eliminan cartas"
    },
    {
        imageSrc: "/images/game-instructions/5.png",
        text: "Ganan si al terminar las 5 rondas solo queda la carta correcta.",
        alt: "Victoria al quedar una carta correcta"
    }
];




