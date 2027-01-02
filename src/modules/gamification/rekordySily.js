// Rekordy siły (UBB-114): największy ciężar, najcięższy hantel i największy tonaż jednego treningu, liczone z historii.
// Poprawiona literówka w treningu poprawia więc i medal.
import { isDumbbell, liftedKg } from '../../data/exerciseTraits.js';
import { jestCardio, rozpiszSuperserie } from '../cardio/cardio.js';
import { treningiDo } from './wyzwaniaModel.js';

const liczba = (v) => parseFloat(String(v ?? '').replace(',', '.')) || 0;

// Decyzja właściciela (2.01.2027): gdzie serię da się odhaczyć, do rekordu liczy się tylko odhaczona. `doOdhaczenia` mają serie
// dodane ręcznie w Treningu, `isCompleted` serie z planu. Zeszyt i dawne treningi nie mają żadnego z tych pól i liczą się całe.
export const nieodhaczona = (s) => s.isCompleted === false || (!!s.doOdhaczenia && s.isCompleted !== true);

// Serie z ciężarem i powtórzeniami; odciążenie, sam ciężar i dawne cardio wpisane jak seria nie są podniesionym ciężarem.
const serie = (t) => rozpiszSuperserie(t.exercises).filter((ex) => !jestCardio(ex.name))
    .flatMap((ex) => (Array.isArray(ex.sets) ? ex.sets : []).filter((s) => s && !nieodhaczona(s))
        .map((s) => ({ nazwa: String(ex.name ?? ''), kg: liftedKg(ex.name, liczba(s.weight)), powt: Math.trunc(liczba(s.reps)) })))
    .filter((s) => s.kg > 0 && s.powt > 0);

// Czy w trwającym treningu jest wpisana seria, która bez odhaczenia nie policzy się do rekordu.
export const czekaNaOdhaczenie = (exercises) => rozpiszSuperserie(exercises).filter((ex) => !jestCardio(ex.name))
    .some((ex) => (Array.isArray(ex.sets) ? ex.sets : []).some((s) => s && nieodhaczona(s) && liczba(s.weight) > 0 && liczba(s.reps) > 0));

// { ciezar, hantel: { kg, powt, nazwa, data }, tonaz: { kg, data } }; rekordu bez żadnej serii nie ma. Przy remisie zostaje pierwsza data.
export function rekordySily(trainings, dzis = null) {
    const wynik = {};
    const sprawdz = (id, kandydat) => { if (kandydat.kg > (wynik[id]?.kg || 0)) wynik[id] = kandydat; };
    for (const { t, data } of treningiDo(trainings, dzis)) {
        let tonaz = 0;
        for (const s of serie(t)) {
            tonaz += s.kg * s.powt;
            sprawdz('ciezar', { ...s, data });
            if (isDumbbell(s.nazwa)) sprawdz('hantel', { ...s, data });
        }
        sprawdz('tonaz', { kg: Math.round(tonaz), data });
    }
    return wynik;
}
