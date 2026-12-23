# Papierowy Notes — PWA

To jest prywatna, instalowalna aplikacja webowa (PWA), przygotowana do uruchamiania na iPhonie z ekranu początkowego.

## Funkcje
- wiele niezależnych list zakupów;
- dodawanie, zmiana nazw i usuwanie list;
- dodawanie, edycja, usuwanie i odhaczanie produktów;
- automatyczne przypisywanie kategorii na podstawie nazwy;
- ręczna zmiana kategorii i dodawanie własnych;
- sortowanie alfabetyczne i według kategorii oraz ręczne przesuwanie produktów w górę i w dół;
- pasek postępu oraz usuwanie odhaczonych pozycji;
- automatyczny zapis w pamięci przeglądarki;
- podstawowa obsługa offline przez Service Worker.

## Uruchomienie na iPhonie
PWA musi być opublikowana pod adresem HTTPS (albo uruchomiona lokalnie w bezpiecznym kontekście). Samo otwarcie `index.html` jako pliku nie wystarczy do instalacji i działania trybu offline.

1. Opublikuj zawartość tego folderu na hostingu obsługującym statyczne strony i HTTPS, np. GitHub Pages lub Cloudflare Pages.
2. Otwórz otrzymany adres w Safari na iPhonie.
3. Naciśnij przycisk Udostępnij.
4. Wybierz „Dodaj do ekranu początkowego”.
5. Jeśli pojawi się opcja „Otwórz jako aplikację internetową”, pozostaw ją włączoną, a następnie wybierz „Dodaj”.

## Dane i prywatność
Listy są przechowywane lokalnie w `localStorage` przeglądarki na urządzeniu. Projekt nie wysyła list na serwer ani nie wymaga konta. Usunięcie danych Safari lub samej aplikacji internetowej może usunąć zapisane listy. Warto okresowo zachować kopię ważnych danych.

## Ważne ograniczenia
- To PWA, nie natywna aplikacja z App Store.
- Dane są lokalne dla danego urządzenia/przeglądarki i nie synchronizują się automatycznie między urządzeniami.
- Automatyczne rozpoznawanie kategorii jest proste, oparte na słowach kluczowych; kategorię można poprawić ręcznie.
- Dla instalacji i Service Workera potrzebny jest HTTPS.

## Zmiana identyfikacji / nazwy
Nazwę, ikonę i kolory można zmieniać w `manifest.webmanifest`, `index.html` i `style.css`.
