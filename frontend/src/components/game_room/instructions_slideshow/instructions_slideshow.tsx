import { ActionIcon, Button, Text } from '@mantine/core';
import { IconChevronLeft, IconChevronRight, IconPointFilled } from '@tabler/icons-react';
import { useCallback, useMemo, useState } from 'react';
import styles from './instructions_slideshow.module.css';

export interface InstructionSlide {
    imageSrc: string;
    text: string;
    alt?: string;
}

interface InstructionsSlideshowProps {
    slides: InstructionSlide[];
    startIndex?: number;
    onIndexChange?: (index: number) => void;
}

const InstructionsSlideshow: React.FC<InstructionsSlideshowProps> = ({ slides, startIndex = 0, onIndexChange }) => {
    const [currentIndex, setCurrentIndex] = useState<number>(Math.min(Math.max(startIndex, 0), Math.max(slides.length - 1, 0)));

    const atStart = currentIndex === 0;
    const atEnd = currentIndex === Math.max(slides.length - 1, 0);

    const current = useMemo(() => slides[currentIndex], [slides, currentIndex]);

    const goPrev = useCallback(() => {
        if (atStart) return;
        const next = currentIndex - 1;
        setCurrentIndex(next);
        onIndexChange?.(next);
    }, [atStart, currentIndex, onIndexChange]);

    const goNext = useCallback(() => {
        if (atEnd) return;
        const next = currentIndex + 1;
        setCurrentIndex(next);
        onIndexChange?.(next);
    }, [atEnd, currentIndex, onIndexChange]);

    if (!slides || slides.length === 0) {
        return null;
    }

    return (
        <div className={styles.container}>
            <div className={styles.mediaArea}>
                <img className={styles.image} src={current.imageSrc} alt={current.alt || 'Instrucción'} />
            </div>
            <div className={styles.textArea}>
                <Text className={styles.text}>
                    {current.text}
                </Text>
            </div>
            <div className={styles.controls}>
                <ActionIcon aria-label="Anterior" variant="default" size="lg" radius="xl" onClick={goPrev} disabled={atStart}>
                    <IconChevronLeft />
                </ActionIcon>
                <div className={styles.dots}>
                    {slides.map((s, i) => (
                        <IconPointFilled key={s.imageSrc || `${s.text}-${i}` } size={14} color={i === currentIndex ? '#dc4925' : '#c4c4c4'} />
                    ))}
                </div>
                <ActionIcon aria-label="Siguiente" variant="default" size="lg" radius="xl" onClick={goNext} disabled={atEnd}>
                    <IconChevronRight />
                </ActionIcon>
            </div>
            <div className={styles.progressFooter}>
                <Button variant="subtle" onClick={goPrev} disabled={atStart}>
                    Anterior
                </Button>
                <span className={styles.counter}>{currentIndex + 1} / {slides.length}</span>
                <Button variant="filled" color="orange" onClick={goNext} disabled={atEnd}>
                    Siguiente
                </Button>
            </div>
        </div>
    );
};

export default InstructionsSlideshow;


