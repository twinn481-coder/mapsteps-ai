-- Shared server AI credential kept encrypted. The designated owner account in
-- Settings can update it automatically without exposing the key to browsers.
CREATE TABLE IF NOT EXISTS shared_ai_credentials (
  id integer PRIMARY KEY CHECK (id = 1),
  base_url text NOT NULL,
  api_key_encrypted text NOT NULL,
  model text NOT NULL,
  vision_model text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Bootstrap from the deployment owner's already-saved encrypted credential.
-- Copying the ciphertext keeps the key encrypted; no plaintext is stored here.
INSERT INTO shared_ai_credentials(id,base_url,api_key_encrypted,model,vision_model,updated_at)
SELECT 1,c.base_url,c.api_key_encrypted,c.model,c.vision_model,now()
FROM ai_credentials c JOIN users u ON u.id=c.user_id
WHERE lower(u.email)=lower('twinn481@gmail.com')
ON CONFLICT(id) DO UPDATE SET
  base_url=EXCLUDED.base_url,
  api_key_encrypted=EXCLUDED.api_key_encrypted,
  model=EXCLUDED.model,
  vision_model=EXCLUDED.vision_model,
  updated_at=now();
