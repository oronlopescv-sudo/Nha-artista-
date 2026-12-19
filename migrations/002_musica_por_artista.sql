-- Música opcional por artista: o administrador liga/desliga o reprodutor no perfil.
-- Por defeito desligado (a contratação é o produto; a música é complementar).
ALTER TABLE artists ADD COLUMN IF NOT EXISTS music_enabled BOOLEAN NOT NULL DEFAULT false;
