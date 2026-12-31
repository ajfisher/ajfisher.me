import settings from '../../../content/text/experiments.yaml?raw';
import { experimentArtwork } from './experiment-artwork.mjs';
import { experimentLinks } from './experiments.mjs';

export const cards = experimentLinks(settings, experimentArtwork);
