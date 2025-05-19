import { useState } from 'react';
import './App.css'
import GameCard, { type CardData } from './components/game_card/game_card'
import CardGrid from './components/card_grid/card_grid';

const mockData: CardData[] = [
  { id: "1", text: "Titanic", voteCount: 0, voters: null, isDiscarded: false },
  { id: "2", text: "Leo Di Caprio", voteCount: 3, voters: null, isDiscarded: false },
  { id: "3", text: "Optimus Prime", voteCount: 1, voters: null, isDiscarded: false },
  { id: "4", text: "Matemática", voteCount: 5, voters: null, isDiscarded: true },
  { id: "5", text: "Ski", voteCount: 2, voters: null, isDiscarded: true },
  { id: "6", text: "Obama", voteCount: 0, voters: null, isDiscarded: true },
  { id: "7", text: "Cactus", voteCount: 4, voters: null, isDiscarded: false },
  { id: "8", text: "Perro", voteCount: 1, voters: null, isDiscarded: true },
  { id: "9", text: "Espejo", voteCount: 0, voters: null, isDiscarded: false },
  { id: "10", text: "Rollers", voteCount: 2, voters: null, isDiscarded: true },
  { id: "11", text: "Laptop", voteCount: 3, voters: null, isDiscarded: false },
  { id: "12", text: "Pepsi", voteCount: 1, voters: null, isDiscarded: true },
  { id: "13", text: "Fútbol", voteCount: 0, voters: null, isDiscarded: false },
  { id: "14", text: "Messi", voteCount: 4, voters: null, isDiscarded: false },
  { id: "15", text: "Abogacia", voteCount: 2, voters: null, isDiscarded: false },
  { id: "16", text: "Pelusa", voteCount: 1, voters: null, isDiscarded: false },
];


function App() {

  const [selectedCardIds, setSelectedCardIds] = useState<Set<string>>(new Set());

  const handleCardClick = (cardId: string) => {
    // 1. Handle User Clicked Cards
    setSelectedCardIds((prev) => {
      const newSet = new Set(prev);
      newSet.has(cardId) ? newSet.delete(cardId) : newSet.add(cardId);
      return newSet;
    });

    // 2. Send vote via WebSocket
    // TODO
  };

  return (
    <>
      <CardGrid
        cards={mockData}
        selectedCardIds={selectedCardIds}
        onCardClick={handleCardClick}
      />
      {/* <GameCard
        id={"1"}
        text={"Titanic"}
        voteCount={0}
        voters={null}
        isDiscarded={false}
        isSelected={false}
        onClick={() => console.log("clicked")}
      />
      <GameCard
        id={"2"}
        text={"Titanic"}
        voteCount={4}
        voters={null}
        isDiscarded={true}
        isSelected={false}
        onClick={() => console.log("clicked")}
      />
      <GameCard
        id={"3"}
        text={"Titanic"}
        voteCount={4}
        voters={null}
        isDiscarded={false}
        isSelected={true}
        onClick={() => console.log("clicked")}
      /> */}
    </>
  )
}

export default App
