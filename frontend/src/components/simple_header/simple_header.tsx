import { Container, Text } from '@mantine/core';
import type React from 'react';
import styles from './simple_header.module.css';

// TODO: Add AuthContext Logic to display authenticated user's name
interface SimpleHeaderProps {
    rightTitle?: string;
    centerTitle?: boolean;
}

const SimpleHeader: React.FC<SimpleHeaderProps> = ({ rightTitle, centerTitle }) => {
    return (
        <header className={styles.header}>
            <Container size="md" className={styles.inner}>
                <Text fw={600} c="white" className={styles.text}>
                    Adiviname
                </Text>
                {rightTitle && centerTitle && (
                    <div className={styles.centerTitle}>
                        <Text fw={800} c="white" className={styles.centerTitleText}>
                            {rightTitle}
                        </Text>
                    </div>
                )}
                {rightTitle && !centerTitle && (
                    <Text fw={700} c="white" className={styles.rightText}>
                        {rightTitle}
                    </Text>
                )}
            </Container>
        </header>
    );
};

export default SimpleHeader;
