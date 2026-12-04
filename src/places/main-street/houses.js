import { house } from '../../world/kit.js';
import { std } from '../../core/materials.js';

house(12.5, 58, 1, { color: 0xf2eee4, roofColor: 0x30333c, pal: 'multi', shutters: std(0x24402e), doorColor: 0x8c2c2c });
house(12.5, 42, 1, { color: 0xb9c7b4, roofColor: 0x3a3d48, pal: 'warm', porch: true, shutters: std(0x5a2a2a), doorColor: 0x2d3d52 }); // neighbour where the old Gilmore stand-in was
house(12.5, 73, 1, { color: 0x9e3b34, trim: 0xf4efe6, pal: 'warm', porch: true, doorColor: 0x22302a });
house(-12.5, 39, -1, { color: 0xe7d9a8, roofColor: 0x3d3f4c, pal: 'warm', porch: true, shutters: std(0x2d3d52) });
house(-12.5, 55, -1, { color: 0x8aa38c, pal: 'multi', doorColor: 0x7a2a2a });
house(-12.5, 70, -1, { color: 0xf4efe6, roofColor: 0x2f323a, pal: 'warm', shutters: std(0x1f2a3a), doorColor: 0x1f2a3a, porch: true });

