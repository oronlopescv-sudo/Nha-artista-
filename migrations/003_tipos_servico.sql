-- Tipos de serviço da lista do dono: aniversário por chamada, videochamada,
-- mensagens gravadas, jantares, festas, atuações em eventos privados…
ALTER TABLE experiences DROP CONSTRAINT IF EXISTS experiences_kind_check;
ALTER TABLE experiences ADD CONSTRAINT experiences_kind_check CHECK (kind IN
  ('video_call','call','custom_video','video_message','greeting','meeting','dinner','party','show','other'));
