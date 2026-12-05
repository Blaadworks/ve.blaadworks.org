export function translator(language?: string) {
    return (english: string, russian: string) => language === 'ru' ? russian : english;
}
