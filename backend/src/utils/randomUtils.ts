export function generateRandomIdx(): string {
    const letters = ['A', 'B', 'C', 'D'];
    const numbers = ['1', '2', '3', '4'];
    
    const randomLetter = letters[Math.floor(Math.random() * letters.length)];
    const randomNumber = numbers[Math.floor(Math.random() * numbers.length)];
    
    return `${randomLetter}${randomNumber}`;
}