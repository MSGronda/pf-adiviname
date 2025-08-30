import React, { useEffect, useState } from 'react';
import { Paper, Text, Stack, Alert, Badge, Group, Loader } from '@mantine/core';
import { IconArrowRight } from '@tabler/icons-react';

interface TransitionPhaseProps {
    message: string;
    subMessage?: string;
}

const TransitionPhase: React.FC<TransitionPhaseProps> = ({ message, subMessage }) => {
    return (
        <Stack gap="md" align="center" justify="center" h="100%">
            <Alert
                icon={<IconArrowRight size="1rem" />}
                title={message}
                color="blue"
                style={{ maxWidth: '500px' }}
            >
                {subMessage && (
                    <Text size="sm" mt="xs">
                        {subMessage}
                    </Text>
                )}
            </Alert>
            <Paper shadow="sm" p="md" radius="md" withBorder style={{ maxWidth: '500px' }}>
                <Stack gap="xs" align="center">
                    <Text size="sm" c="dimmed" ta="center">
                        Preparando siguiente fase...
                    </Text>
                </Stack>
            </Paper>
        </Stack>
    );
};

export default TransitionPhase;
