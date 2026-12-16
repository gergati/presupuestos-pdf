const STORAGE_KEY = 'gng_metal_quote_draft_v1';
const COUNTER_KEY = 'gng_metal_quote_counter_v1';

export function getNextQuoteNumber() {
    try {
        const raw = localStorage.getItem(COUNTER_KEY);
        const num = raw ? parseInt(raw, 10) : 1;
        return String(isNaN(num) ? 1 : num).padStart(4, '0');
    } catch {
        return '0001';
    }
}

export function incrementQuoteNumber(currentNumberStr) {
    try {
        const current = parseInt(currentNumberStr, 10);
        if (!isNaN(current)) {
            localStorage.setItem(COUNTER_KEY, String(current + 1));
        }
    } catch {
        // Ignorar si localStorage no está disponible
    }
}

export function saveDraft(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch (err) {
        console.error('Error guardando borrador en LocalStorage:', err);
        return false;
    }
}

export function loadDraft() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (err) {
        console.error('Error leyendo borrador desde LocalStorage:', err);
        return null;
    }
}

export function clearDraft() {
    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
        console.error('Error limpiando borrador:', err);
    }
}
