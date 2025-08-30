import { Text, Paper, Group, Progress, Stack } from '@mantine/core';

interface TimerProps {
    seconds: number;
    phase: string;
}

const Timer: React.FC<TimerProps> = ({ seconds, phase }) => {
    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    // Valores máximos de tiempo por fase (debe coincidir con el backend)
    let maxSeconds = 30;
    if (phase === 'discussion_time') {
        maxSeconds = 30;
    }
    if (phase === 'voting_time') {
        maxSeconds = 30;
    }

    const progress = (seconds / maxSeconds) * 100;

    const getPhaseTitle = () => {
        switch (phase) {
            case 'discussion_time':
                return 'Discusión';
            case 'voting_time':
                return 'Votación';
            default:
                return 'Tiempo restante';
        }
    };

    return (
        <Paper shadow="sm" p="md" radius="md" withBorder>
            <Stack gap="xs">
                <Text fw={700} size="md">
                    {getPhaseTitle()}
                </Text>
                <Text size="xl" fw={700} c={seconds <= 10 ? 'red' : 'blue'}>
                    {formatTime(seconds)}
                </Text>
                <Progress
                    value={progress}
                    color={seconds <= 10 ? 'red' : 'blue'}
                    size="md"
                    radius="md"
                />
            </Stack>
        </Paper>
    );
};

export default Timer;
