import { Container, Text } from '@mantine/core';
import type React from 'react';
import styles from './simple_header.module.css';

// TODO: Add AuthContext Logic to display authenticated user's name
const SimpleHeader: React.FC = () => {
    return (
        <header className={styles.header}>
            <Container size="md" className={styles.inner}>
                <Text fw={600} c="white" className={styles.text}>
                    Adiviname
                </Text>
            </Container>
        </header>
    );
};

export default SimpleHeader;
