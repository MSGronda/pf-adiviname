import { useState, useEffect, useCallback, useRef } from 'react';
import { useSocket } from '../web_sockets/socketProvider';
import { WSEvents } from '../web_sockets/WSEvents';
import type { GamePhase, GameCardProps } from '../types/game';
import { GamePhases } from '../types/game';

export interface GameState {
    phase: GamePhase;
    round: number;
    roomState?: 'lobby' | 'in_game'; // Añadir roomState del backend
    deck: {
        id: string;
        title: string;
        theme: string;
        cards: GameCardProps[];
        hints: Array<{ hint1: string; hint2: string }>;
    } | null;
    selectedHints: string[]; // Array de hints seleccionadas por ronda
    discardedCards: string[];
    gameMaster: {
        nickname: string;
        socketId: string;
        isAdmin: boolean;
    } | null;
    isGameMaster: boolean;
    secretCardId: string | null;
    secretCardName: string | null;
    votes: Record<string, string[]>;
    yourVotes: string[];
    timeLeft: number;
    totalVotes: Record<string, number>;
    quorum: number;
    gameResult: 'win' | 'loss' | null;
}

export const useGameState = (initialNickname: string) => {
    const socket = useSocket();

    // Reduce console logs to avoid spam
    const logOnce = useRef(false);
    if (!logOnce.current) {
        console.log('useGameState: Hook initialized with nickname:', initialNickname);
        console.log('useGameState: Socket available:', !!socket);
        console.log('useGameState: Socket connected:', socket?.connected);
        logOnce.current = true;
    }

    const [nickname, setNickname] = useState(initialNickname);
    const [gameState, setGameState] = useState<GameState>({
        phase: GamePhases.WaitingForHint,
        round: 1,
        roomState: 'lobby', // Inicializar en lobby
        deck: null,
        selectedHints: [],
        discardedCards: [],
        gameMaster: null,
        isGameMaster: false,
        secretCardId: null,
        secretCardName: null,
        votes: {},
        yourVotes: [],
        timeLeft: 0,
        totalVotes: {},
        quorum: 0,
        gameResult: null,
    });

    const [isConnected, setIsConnected] = useState(false);

    // Socket event handlers
    const handleGameStarted = useCallback(
        (data: any) => {
            console.log('useGameState: GAME_STARTED received:', data);
            console.log('useGameState: Current nickname:', nickname);
            console.log('useGameState: Data gameMaster:', data.gameMaster);
            console.log('useGameState: Data deck:', data.deck);
            console.log('useGameState: Is game master?', data.gameMaster?.nickname === nickname);

            setGameState(prev => {
                const newState = {
                    ...prev,
                    roomState: data.roomState || 'in_game', // Use roomState from backend
                    gameMaster: data.gameMaster,
                    deck: data.deck,
                    isGameMaster: data.gameMaster?.nickname === nickname,
                    phase: GamePhases.WaitingForHint,
                    round: 1,
                };
                console.log('useGameState: Setting new state after GAME_STARTED:', newState);
                return newState;
            });
        },
        [nickname]
    );

    const handleSecretCard = useCallback((data: any) => {
        console.log('useGameState: SECRET_CARD event received with data:', data);
        setGameState(prev => {
            console.log(
                'useGameState: Current state before SECRET_CARD:',
                JSON.stringify(prev, null, 2)
            );
            const newState = {
                ...prev,
                secretCardId: data.secretCardId,
                secretCardName: data.secretCardName,
            };
            console.log('useGameState: Setting new state after SECRET_CARD:', newState);
            console.log('useGameState: SECRET_CARD - data.secretCardId value:', data.secretCardId);
            return newState;
        });
    }, []);

    const handleHintSelected = useCallback((data: any) => {
        setGameState(prev => ({
            ...prev,
            phase: GamePhases.HintSelected,
            selectedHints: [...prev.selectedHints, data.hint],
        }));
    }, []);

    const handleDiscussionTime = useCallback((data: any) => {
        console.log('useGameState: DISCUSSION_TIME received:', data);
        setGameState(prev => ({
            ...prev,
            phase: GamePhases.DiscussionTime,
            timeLeft: data.timeLeft,
            // Don't reset currentHint here, keep existing data
        }));
    }, []);

    const handleVotingTime = useCallback((data: any) => {
        console.log('useGameState: VOTING_TIME received:', data);
        console.log('useGameState: VOTING_TIME - current state before update:', {
            phase: 'VotingTime',
            timeLeft: data.timeLeft,
            currentHint: 'preserved from previous state',
        });
        setGameState(prev => ({
            ...prev,
            phase: GamePhases.VotingTime,
            timeLeft: data.timeLeft,
            // Don't reset votes, yourVotes, or currentHint here, keep existing data
        }));
    }, []);

    const handleCardVoted = useCallback(
        (data: any) => {
            console.log('useGameState: CARD_VOTED received:', data);
            setGameState(prev => {
                const newVotes = { ...prev.votes };
                if (!newVotes[data.nickname]) {
                    newVotes[data.nickname] = [];
                }

                if (data.selected) {
                    if (!newVotes[data.nickname].includes(data.cardId)) {
                        newVotes[data.nickname] = [...newVotes[data.nickname], data.cardId];
                    }
                } else {
                    newVotes[data.nickname] = newVotes[data.nickname].filter(
                        id => id !== data.cardId
                    );
                }

                // Update yourVotes if it's the current user
                let newYourVotes = prev.yourVotes;
                if (data.nickname === nickname) {
                    if (data.selected) {
                        newYourVotes = [...(prev.yourVotes || []), data.cardId];
                    } else {
                        newYourVotes = (prev.yourVotes || []).filter(id => id !== data.cardId);
                    }
                }

                console.log('useGameState: Updated yourVotes:', newYourVotes);
                console.log('useGameState: Updated votes:', newVotes);

                return {
                    ...prev,
                    votes: newVotes,
                    yourVotes: newYourVotes,
                };
            });
        },
        [nickname]
    );

    const handleVotingEnded = useCallback(() => {
        setGameState(prev => ({
            ...prev,
            phase: GamePhases.RoundResults,
        }));
    }, []);

    const handleDiscardedCards = useCallback((data: any) => {
        setGameState(prev => {
            // Update deck.cards to set isDiscarded=true for discarded cards
            let updatedDeck = prev.deck;
            if (prev.deck) {
                const discardedIds = new Set(data.discarded);
                updatedDeck = {
                    ...prev.deck,
                    cards: prev.deck.cards.map(card =>
                        discardedIds.has(card.id) ? { ...card, isDiscarded: true } : card
                    ),
                };
            }
            return {
                ...prev,
                deck: updatedDeck,
                discardedCards: [...prev.discardedCards, ...data.discarded],
                totalVotes: data.totalVotes || {},
                quorum: data.quorum || 0,
            };
        });
    }, []);

    const handleNextRoundStarted = useCallback((data: any) => {
        setGameState(prev => ({
            ...prev,
            phase: GamePhases.WaitingForHint,
            round: data.round,
            votes: {},
            yourVotes: [],
            // NO limpiar selectedHints - mantener las hints de rondas anteriores
            // NO limpiar secretCardId y secretCardName - mantener la carta secreta
        }));
    }, []);

    const handleGameEnded = useCallback((data: any) => {
        console.log('useGameState: GAME_ENDED received:', data);
        console.log('useGameState: GAME_ENDED - secretCardId:', data.secretCardId);
        console.log('useGameState: GAME_ENDED - result:', data.result);
        console.log('useGameState: GAME_ENDED - deck:', data.deck);
        console.log('useGameState: GAME_ENDED - discardedCards:', data.discardedCards);

        setGameState(prev => ({
            ...prev,
            phase: GamePhases.GameEnded,
            secretCardId: data.secretCardId,
            gameResult: data.result,
            deck: data.deck,
            discardedCards: data.discardedCards || [],
        }));
    }, []);

    const handleNewGameStarted = useCallback(() => {
        console.log('useGameState: NEW_GAME_STARTED received - resetting game state');
        setGameState(prev => ({
            ...prev,
            roomState: 'lobby',
            phase: GamePhases.WaitingForHint,
            round: 1,
            deck: null, // TODO: is this okay? when the game starts again the deck will be passed again
            selectedHints: [],
            discardedCards: [],
            gameMaster: null,
            isGameMaster: false,
            secretCardId: null,
            secretCardName: null,
            votes: {},
            yourVotes: [],
            timeLeft: 0,
            totalVotes: {},
            quorum: 0,
            gameResult: null,
        }));
    }, []);

    const handleGameState = useCallback((data: any) => {
        console.log('useGameState: GAME_STATE received:', data);
        console.log('useGameState: GAME_STATE - phase:', data.phase);
        console.log('useGameState: GAME_STATE - yourVotes:', data.yourVotes);
        console.log('useGameState: GAME_STATE - votes:', data.votes);
        console.log('useGameState: GAME_STATE - round:', data.round);
        console.log('useGameState: GAME_STATE - selectedHint:', data.selectedHint);
        console.log('useGameState: GAME_STATE - selectedHints:', data.selectedHints);
        // Update nickname if present in payload
        if (data.nickname && data.nickname !== nickname) {
            setNickname(data.nickname);
        }
        setGameState(prev => ({
            ...prev,
            roomState: data.roomState || 'in_game', // Use roomState from backend
            round: data.round || 1, // Use round from backend
            phase: data.phase,
            deck: data.deck,
            // Preservar selectedHints existentes si no se reciben nuevas
            selectedHints: data.selectedHints || prev.selectedHints,
            discardedCards: data.discardedCards || [],
            votes: data.votes || {},
            yourVotes: Array.isArray(data.yourVotes) ? data.yourVotes : [],
            totalVotes: data.totalVotes || {},
            quorum: data.quorum || 0,
            gameMaster: data.gameMaster || prev.gameMaster,
            isGameMaster: data.gameMaster?.nickname === data.nickname,
        }));
    }, [nickname]);

    // Game actions
    const selectHint = useCallback(
        (hint: string) => {
            socket.emit(WSEvents.SELECT_HINT, { hint });
        },
        [socket]
    );

    const voteCard = useCallback(
        (cardId: string, selected: boolean) => {
            // Optimistically update yourVotes for instant UI feedback
            setGameState(prev => {
                let newYourVotes = prev.yourVotes;
                if (selected) {
                    if (!newYourVotes.includes(cardId)) {
                        newYourVotes = [...newYourVotes, cardId];
                    }
                } else {
                    newYourVotes = newYourVotes.filter(id => id !== cardId);
                }
                return {
                    ...prev,
                    yourVotes: newYourVotes,
                };
            });
            socket.emit(WSEvents.VOTE_CARD, { cardId, selected });
        },
        [socket]
    );

    // Socket connection management
    useEffect(() => {
        if (!socket) {
            console.log('useGameState: No socket available');
            return;
        }

        console.log(
            'useGameState: Setting up socket listeners, current connection state:',
            socket.connected
        );

        // Set initial connection state
        setIsConnected(socket.connected);

        const handleConnect = () => {
            console.log('useGameState: Socket connected');
            setIsConnected(true);
        };

        const handleDisconnect = () => {
            console.log('useGameState: Socket disconnected');
            setIsConnected(false);
        };

        socket.on('connect', handleConnect);
        socket.on('disconnect', handleDisconnect);
        socket.on(WSEvents.GAME_STARTED, handleGameStarted);
        socket.on(WSEvents.SECRET_CARD, handleSecretCard);
        socket.on(WSEvents.HINT_SELECTED, handleHintSelected);
        socket.on(WSEvents.DISCUSSION_TIME, handleDiscussionTime);
        socket.on(WSEvents.VOTING_TIME, handleVotingTime);
        socket.on(WSEvents.CARD_VOTED, handleCardVoted);
        socket.on(WSEvents.VOTING_ENDED, handleVotingEnded);
        socket.on(WSEvents.DISCARDED_CARDS, handleDiscardedCards);
        socket.on(WSEvents.NEXT_ROUND_STARTED, handleNextRoundStarted);
        socket.on(WSEvents.GAME_ENDED, handleGameEnded);
        socket.on(WSEvents.GAME_STATE, handleGameState);
        socket.on(WSEvents.NEW_GAME_STARTED, handleNewGameStarted);

        return () => {
            socket.off('connect', handleConnect);
            socket.off('disconnect', handleDisconnect);
            socket.off(WSEvents.GAME_STARTED, handleGameStarted);
            socket.off(WSEvents.SECRET_CARD, handleSecretCard);
            socket.off(WSEvents.HINT_SELECTED, handleHintSelected);
            socket.off(WSEvents.DISCUSSION_TIME, handleDiscussionTime);
            socket.off(WSEvents.VOTING_TIME, handleVotingTime);
            socket.off(WSEvents.CARD_VOTED, handleCardVoted);
            socket.off(WSEvents.VOTING_ENDED, handleVotingEnded);
            socket.off(WSEvents.DISCARDED_CARDS, handleDiscardedCards);
            socket.off(WSEvents.NEXT_ROUND_STARTED, handleNextRoundStarted);
            socket.off(WSEvents.GAME_ENDED, handleGameEnded);
            socket.off(WSEvents.GAME_STATE, handleGameState);
            socket.off(WSEvents.NEW_GAME_STARTED, handleNewGameStarted);
        };
    }, [
        socket,
        handleGameStarted,
        handleSecretCard,
        handleHintSelected,
        handleDiscussionTime,
        handleVotingTime,
        handleCardVoted,
        handleVotingEnded,
        handleDiscardedCards,
        handleNextRoundStarted,
        handleGameEnded,
        handleGameState,
        handleNewGameStarted,
    ]);

    return {
        gameState,
        isConnected,
        selectHint,
        voteCard,
        // Getters computados para evitar duplicación de estado
        getCurrentHint: () => {
            const roundIndex = gameState.round - 1;
            console.log(
                'getCurrentHint: round:',
                gameState.round,
                'index:',
                roundIndex,
                'selectedHints:',
                gameState.selectedHints
            );
            return gameState.selectedHints[roundIndex] || null;
        },
        getCurrentHintPair: () => {
            const roundIndex = gameState.round - 1;
            console.log(
                'getCurrentHintPair: round:',
                gameState.round,
                'index:',
                roundIndex,
                'deck hints:',
                gameState.deck?.hints
            );
            return gameState.deck?.hints[roundIndex] || null;
        },
        nickname,
        setNickname,
    };
};
