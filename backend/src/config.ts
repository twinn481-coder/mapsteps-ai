export type ProviderConfiguration={
  baseUrl?:string;
  apiKey?:string;
  model?:string;
  visionModel?:string;
};

export function providerReadiness(config:ProviderConfiguration){
  const hasEndpoint=Boolean(config.baseUrl?.trim());
  const hasKey=Boolean(config.apiKey?.trim());
  const chat=hasEndpoint&&hasKey&&Boolean(config.model?.trim());
  const vision=hasEndpoint&&hasKey&&Boolean((config.visionModel||config.model)?.trim());
  return{
    ai:chat?"configured":"not_configured",
    vision:vision?"configured":"not_configured",
  } as const;
}
