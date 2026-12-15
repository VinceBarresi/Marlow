import { faker } from "@faker-js/faker";

// Same seed as the shop catalog. One short sentence, under the 200 character gift-message limit.
faker.seed(20261115);

export const sampleGiftMessage = faker.lorem.sentence({ min: 4, max: 8 });
