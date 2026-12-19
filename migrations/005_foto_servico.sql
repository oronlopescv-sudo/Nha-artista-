-- Fotografia de cada serviço (cartões do catálogo de serviços no perfil)
ALTER TABLE experiences ADD COLUMN IF NOT EXISTS image_path TEXT;
