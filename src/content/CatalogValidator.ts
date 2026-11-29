import type { Catalog } from '../types';
import { Validator, type AssetCheck } from './Validator';
import { GameValidator, type GameRules } from './validators/GameValidator';
import { RaidValidator } from './validators/RaidValidator';

export class CatalogValidator {
  private readonly v: Validator;

  constructor(assetExists?: AssetCheck) {
    this.v = new Validator(assetExists);
  }

  games(value: unknown): GameRules {
    return new GameValidator(this.v).validate(value);
  }

  raids(rules: GameRules): RaidValidator {
    return new RaidValidator(this.v, rules);
  }

  validate(input: unknown): asserts input is Catalog {
    const c = this.v.object(input, 'catalog');
    const raids = this.raids(this.games(c.games));
    this.v.list(c.raids, 'raids').forEach((raid, i) => raids.validate(raid, `raids[${i}]`));
  }
}

export function validateCatalog(input: unknown, assetExists?: AssetCheck): asserts input is Catalog {
  const validator: CatalogValidator = new CatalogValidator(assetExists);
  validator.validate(input);
}
