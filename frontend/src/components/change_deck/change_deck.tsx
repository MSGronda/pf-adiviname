import React, { useEffect, useState } from 'react';
import styles from './change_deck.module.css';
import { DeckService } from '../../services/deck_service';
import type { DeckDTO } from '../../services/dtos/deck_dtos';
import DeckDetailsModal from '../../pages/create_room/deck_details_modal';
import DeckCreationModal from '../../pages/create_room/deck_creation_modal';
import { parseBackendError } from '../../utils/apiErrorHandling';

// Simple Info Icon
const InfoIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10"></circle>
    <path d="M12 16v-4"></path>
    <path d="M12 8h.01"></path>
  </svg>
);

interface ChangeDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeckSelected: (deck: DeckDTO) => void;
  currentDeckId?: number;
}

const ChangeDeckModal: React.FC<ChangeDeckModalProps> = ({
  isOpen,
  onClose,
  onDeckSelected,
  currentDeckId,
}) => {
  const [decks, setDecks] = useState<DeckDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailsDeck, setDetailsDeck] = useState<DeckDTO | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    loadDecks();
  }, [isOpen]);

  const loadDecks = async () => {
    try {
      setLoading(true);
      const response = await DeckService.getAllDecks();
      setDecks(response.decks ?? []);
    } catch (err: any) {
      const { error_description } = parseBackendError(err);
      setError(error_description || 'Error al cargar los mazos');
    } finally {
      setLoading(false);
    }
  };

  const handleDeckClick = (deck: DeckDTO) => {
    setDetailsDeck(deck);
  };

  const handleDeckSelect = (deck: DeckDTO) => {
    onDeckSelected(deck);
    setDetailsDeck(null);
    onClose();
  };

  const handleDeckCreated = async (deck: DeckDTO) => {
    // Llamar a save deck
    try {
      const response = await DeckService.saveDeck(deck);
      // Use response.deck to use the saved deck with correct ID
      setDecks(prev => [response.deck, ...prev]);
      setCreateOpen(false);
    } catch (err: any) {
      const { error_description } = parseBackendError(err);
      setError(error_description || 'Error al guardar el mazo');
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <h3 className={styles.sectionTitle}>Selecciona un mazo de cartas o crea uno</h3>
        <div className={styles.row}>
          <button onClick={onClose} className={styles.backButton}>Cerrar ✕</button>
          <button onClick={() => setCreateOpen(true)} className={styles.createButton}>+ Crear mazo</button>
        </div>
        <br />


        {loading ? (
          <div className={styles.loadingContainer}>
            <div className={styles.spinner}></div>
            <p>Cargando mazos...</p>
          </div>
        ) : decks.length === 0 ? (
          <div className={styles.noDecks}>
            <p>No hay mazos disponibles en este momento.</p>
          </div>
        ) : (
          <div className={styles.deckOptions}>
            {decks.map(deck => (
              <div
                key={deck.id}
                className={`${styles.deckOption} ${currentDeckId === deck.id ? styles.selected : ''}`}
                onClick={() => handleDeckClick(deck)}
              >
                <div className={styles.deckHeader}>
                  <h4 className={styles.deckName}>{deck.title}</h4>
                </div>
                <p className={styles.deckTheme}>{deck.theme}</p>
                <div className={styles.infoIcon}>
                  <InfoIcon size={16} />
                </div>
                {currentDeckId === deck.id && (
                  <div className={styles.selectedIndicator}>✓ Seleccionado</div>
                )}
              </div>
            ))}
          </div>
        )}

        {error && <p className={styles.error}>{error}</p>}
      </div>

      {detailsDeck && (
        <DeckDetailsModal
          deck={detailsDeck}
          isOpen={true}
          onClose={() => setDetailsDeck(null)}
          onSelect={() => handleDeckSelect(detailsDeck)}
        />
      )}

      <DeckCreationModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onDeckCreated={handleDeckCreated}
      />
    </div>
  );
};

export default ChangeDeckModal;