// Volta (EV make) accents: cyan glow parts and cool white lamps
const EV_CYAN = 0x3ff2ff, EV_LAMP = 0xe6f7ff;
const DESIGNS = {
  // ---- Volta (EV make, Joshua 12-13): closed or glossy-black noses, light bars, glass
  // roofs, cyan charge accents. No exhausts: nitro fires from a cyan thruster slot.
  // Volta Dyna (T1): an e-lorry (kei truck) after a student's brick-built model.
  // Joshua 12-13: cargo bed 20% shorter, body 10% taller.
  dyna(P) {
    const W = 1.9, R = 0.38 * WHEEL_SIZE, WZ = 1.12;
    const F = z => z - 0.16, B = z => -0.56 + (z + 0.4) * 0.805, H = y => y * 1.1;   // front shift, bed squeeze, height
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.85, z: WZ, rim: 0xb8bcc4, spokes: 5 });
    P.exhaust = [[0, H(0.36), B(-2.06)]];
    const top = [[F(2.02), H(0.36)], [F(2.04), H(0.6)], [F(1.9), H(0.78)], [F(1.5), H(0.88)], [F(1.2), H(0.9)], [F(-0.4), H(0.9)], [F(-0.42), H(0.74)], [B(-2.02), H(0.74)], [B(-2.04), H(0.36)]];
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.05);
    // tall cab with a visor that overhangs the windscreen
    P.paint.push(profileGeo([[F(1.22), H(0.88)], [F(0.96), H(1.42)], [F(1.06), H(1.46)], [F(1.0), H(1.58)], [F(0.8), H(1.62)], [F(-0.38), H(1.62)], [F(-0.38), H(0.88)]], 1.74, 0.04));
    P.glass.push(slabGeo(F(1.2), H(0.92), F(0.95), H(1.44), 1.56, 0.02, 0.04));
    P.glass.push(profileGeo([[F(1.06), H(0.98)], [F(0.9), H(1.4)], [F(0.42), H(1.42)], [F(0.42), H(0.98)]], 1.82, 0));
    P.glass.push(profileGeo([[F(0.34), H(0.98)], [F(0.34), H(1.42)], [F(-0.12), H(1.42)], [F(-0.12), H(0.98)]], 1.82, 0));
    P.glass.push(boxGeo(1.2, 0.34, 0.02, 0, H(1.24), F(-0.43)));
    // bed (Joshua 12-13): open on top, but the walls and tailgate are solid and sit flush
    // with the body sides and tail, overlapping the cab and each other so no gap shows
    const b0 = F(-0.42), b1 = B(-2.04), top1 = H(0.74) + 0.3, tail = b1 - 0.05;
    for (const s of [-1, 1]) P.paint.push(boxGeo(0.14, top1 - 0.5, b0 + 0.06 - tail, s * 0.83, (top1 + 0.5) / 2, (b0 + 0.06 + tail) / 2));
    P.paint.push(boxGeo(1.8, top1 - 0.5, 0.14, 0, (top1 + 0.5) / 2, tail + 0.07));
    P.detail.push([boxGeo(1.54, 0.02, b0 - tail - 0.16, 0, H(0.74) + 0.06, (b0 + tail) / 2 + 0.02), COL.trim]);
    for (const k of [0.25, 0.5, 0.75]) P.detail.push([boxGeo(1.5, 0.025, 0.05, 0, H(0.74) + 0.075, b0 - (b0 - tail) * k), COL.carbon]);
    // nose: clear corner lamps with amber markers, black bumper with slats
    for (const s of [-1, 1]) {
      P.light.push([boxGeo(0.4, 0.22, 0.08, s * 0.68, H(0.6), F(2.06)), EV_LAMP]);
      P.light.push([boxGeo(0.05, 0.14, 0.14, s * 0.92, H(0.6), F(1.95)), COL.amber]);
    }
    P.detail.push([boxGeo(1.86, 0.22, 0.12, 0, H(0.38), F(2.0)), COL.carbon]);
    for (const y of [0.34, 0.42]) P.detail.push([boxGeo(1.0, 0.025, 0.04, 0, H(y), F(2.07)), COL.grille]);
    P.light.push([boxGeo(0.1, 0.1, 0.03, 0, H(0.67), F(2.06)), EV_CYAN]);
    // tail: tall red lamps on the corners, plate, black bumper
    for (const s of [-1, 1]) P.light.push([boxGeo(0.14, 0.32, 0.05, s * 0.8, H(0.72), b1 - 0.08), COL.red]);
    P.detail.push([boxGeo(0.5, 0.14, 0.03, 0, H(0.56), b1 - 0.07), COL.plate], [boxGeo(1.86, 0.2, 0.12, 0, H(0.38), b1 - 0.02), COL.carbon]);
    for (const s of [-1, 1]) {
      P.detail.push([boxGeo(0.06, 0.15, 2 * (WZ - R) - 0.2, s * 0.93, H(0.36), 0), COL.carbon]);   // black sills
      P.detail.push([boxGeo(0.012, 0.46, 0.012, s * 0.9, H(0.68), F(-0.36)), COL.trim]);
      P.detail.push([boxGeo(0.015, 0.025, 0.14, s * 0.905, H(0.82), F(0.1)), COL.chrome]);
      P.paint.push(boxGeo(0.14, 0.1, 0.1, s * 0.92, H(1.04), F(1.05)));
    }
    P.light.push([boxGeo(0.02, 0.08, 0.12, 0.925, H(0.8), F(-0.9) + 0.2), EV_CYAN]);   // charge port
  },
  // Volta Watta (T2): a cute, retro-modern electric city hatch. Short and upright,
  // round lamps set in a glossy black face, glossy black tail with round lamps
  watta(P) {
    const W = 1.88, R = 0.39 * WHEEL_SIZE, WZ = 1.18;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.85, z: WZ, rim: 0x3a3d44, spokes: 8 });
    P.exhaust = [[0, 0.34, -1.9]];
    const top = [[1.84, 0.36], [1.86, 0.7], [1.72, 0.84], [1.2, 0.88], [0.95, 0.9], [-1.6, 0.94], [-1.82, 0.9], [-1.84, 0.36]];
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.06);
    P.paint.push(profileGeo([[0.98, 0.9], [0.4, 1.46], [-1.0, 1.5], [-1.5, 1.4], [-1.72, 1.02], [-1.74, 0.94]], 1.64, 0.07));
    P.glass.push(profileGeo([[0.76, 0.98], [0.38, 1.4], [-0.95, 1.43], [-1.16, 1.3], [-1.18, 0.98]], 1.8, 0));
    P.glass.push(slabGeo(0.96, 0.94, 0.4, 1.5, 1.5, 0.02, 0.07));
    P.glass.push(slabGeo(-1.12, 1.49, -1.58, 1.33, 1.36, 0.02, 0.07));
    // glossy black face with two round lamps, cyan charge flap in the bonnet
    P.glass.push(slabGeo(1.88, 0.5, 1.8, 0.8, 1.56, 0.03, 0.07));
    for (const s of [-1, 1]) {
      P.light.push([new THREE.TorusGeometry(0.11, 0.022, 6, 24).translate(s * 0.56, 0.66, 1.95), EV_LAMP]);
      P.light.push([cylGeo(0.045, 0.04, s * 0.56, 0.66, 1.94, 'z', 16), EV_LAMP]);
    }
    P.glass.push(slabGeo(1.6, 0.86, 1.35, 0.88, 0.34, 0.02, 0.07));
    P.light.push([boxGeo(0.16, 0.015, 0.03, 0, 0.95, 1.5), EV_CYAN]);
    P.detail.push([boxGeo(1.7, 0.16, 0.12, 0, 0.38, 1.86), COL.carbon]);
    // tail: glossy black panel with round lamps, plate below
    P.glass.push(slabGeo(-1.88, 0.6, -1.84, 0.86, 1.56, 0.03, 0.07));
    for (const s of [-1, 1]) {
      P.light.push([new THREE.TorusGeometry(0.1, 0.025, 6, 24).translate(s * 0.56, 0.74, -1.96), COL.red]);
      P.light.push([cylGeo(0.04, 0.04, s * 0.56, 0.74, -1.95, 'z', 16), COL.red]);
    }
    P.detail.push([boxGeo(0.48, 0.13, 0.03, 0, 0.5, -1.91), COL.plate], [boxGeo(1.7, 0.14, 0.12, 0, 0.36, -1.86), COL.carbon]);
    P.light.push([boxGeo(0.6, 0.03, 0.03, 0, 0.36, -1.93), EV_CYAN]);
    for (const s of [-1, 1]) {
      P.paint.push(boxGeo(0.12, 0.08, 0.1, s * 0.84, 1.02, 0.82));                       // camera mirrors
      P.detail.push([boxGeo(0.06, 0.1, 1.3, s * 0.92, 0.33, 0), COL.carbon]);
      P.detail.push([boxGeo(0.012, 0.36, 0.012, s * 0.93, 0.68, 0.0), COL.trim]);
      P.detail.push([boxGeo(0.015, 0.02, 0.16, s * 0.935, 0.84, 0.35), COL.chrome], [boxGeo(0.015, 0.02, 0.16, s * 0.935, 0.86, -0.6), COL.chrome]);
    }
  },
  // Volta Ampera (T3): a mid-engine electric supercar with a rounded arched roof,
  // high squared tail, big dark single-frame grille, contrast side blades, no wing
  ampera(P) {
    const W = 1.96, R = 0.4 * WHEEL_SIZE, WZ = 1.34;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.87, z: WZ, rim: 0xc9ccd6, spokes: 5 });
    P.exhaust = [[0, 0.44, -2.14]];
    const top = [[2.14, 0.36], [2.16, 0.56], [1.95, 0.7], [1.4, 0.8], [0.95, 0.86], [-1.2, 0.98], [-1.9, 1.02], [-2.1, 1.0], [-2.14, 0.7], [-2.1, 0.36]];
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.06);
    // rounded dome cabin, glass all round, glass deck behind it between two sails
    P.paint.push(profileGeo([[0.95, 0.86], [0.55, 1.14], [0.15, 1.28], [-0.35, 1.31], [-0.8, 1.24], [-1.15, 1.08], [-1.2, 0.96]], 1.5, 0.05));
    P.glass.push(profileGeo([[0.75, 0.92], [0.5, 1.1], [0.12, 1.23], [-0.34, 1.25], [-0.72, 1.18], [-0.95, 1.04], [-0.98, 0.92]], 1.53, 0));
    P.glass.push(slabGeo(0.94, 0.88, 0.3, 1.27, 1.32, 0.02, 0.05));
    for (const s of [-1, 1]) P.paint.push(profileGeo([[-1.05, 1.12], [-1.95, 1.04], [-1.98, 1.0], [-1.05, 1.0]], 0.14, 0.02, s * 0.62));
    P.glass.push(slabGeo(-1.15, 1.06, -1.9, 1.06, 1.06, 0.02, 0.0));
    // side blades (chrome colour) with a small intake
    for (const s of [-1, 1]) {
      P.detail.push([profileGeo([[-0.2, 0.38], [-0.4, 1.02], [-0.92, 1.02], [-0.76, 0.38]], 0.05, 0, s * 0.955), COL.chrome]);
      P.detail.push([profileGeo([[-0.5, 0.5], [-0.56, 0.74], [-0.76, 0.74], [-0.7, 0.5]], 0.05, 0, s * 0.975), COL.grille]);
    }
    // nose: big dark single-frame grille, angled lamps with a light line, splitter
    P.detail.push([slabGeo(2.2, 0.32, 2.16, 0.62, 0.9, 0.04, 0.02), COL.grille], [boxGeo(0.94, 0.03, 0.04, 0, 0.63, 2.18), COL.chrome]);
    for (let k = 0; k < 4; k++) P.detail.push([boxGeo(0.84, 0.015, 0.04, 0, 0.38 + k * 0.065, 2.21), COL.trim]);
    for (const s of [-1, 1]) {
      P.light.push([slabGeo(2.1, 0.64, 1.9, 0.72, 0.46, 0.02, 0.05, s * 0.68), EV_LAMP]);
      P.light.push([boxGeo(0.36, 0.02, 0.04, s * 0.7, 0.58, 2.14), EV_LAMP]);
      P.detail.push([boxGeo(0.22, 0.16, 0.04, s * 0.78, 0.38, 2.14), COL.grille]);
    }
    P.light.push([boxGeo(0.1, 0.1, 0.03, 0, 0.7, 2.18), EV_CYAN]);
    P.detail.push([boxGeo(1.86, 0.04, 0.28, 0, 0.28, 2.06), COL.carbon]);
    // tall squared tail: mesh panel, lamp strips top and sides, diffuser, thruster slot
    P.detail.push([boxGeo(1.8, 0.36, 0.03, 0, 0.7, -2.18), COL.grille], [boxGeo(0.46, 0.12, 0.03, 0, 0.66, -2.19), COL.plate]);
    for (const s of [-1, 1]) P.light.push([boxGeo(0.62, 0.05, 0.04, s * 0.58, 0.92, -2.18), COL.red], [boxGeo(0.05, 0.22, 0.04, s * 0.88, 0.82, -2.18), COL.red]);
    P.detail.push([boxGeo(1.6, 0.14, 0.28, 0, 0.36, -2.02), COL.carbon]);
    for (const x of [-0.5, -0.25, 0.25, 0.5]) P.detail.push([boxGeo(0.025, 0.18, 0.3, x, 0.36, -2.03), COL.trim]);
    P.light.push([boxGeo(0.5, 0.035, 0.03, 0, 0.46, -2.2), EV_CYAN]);
    for (const s of [-1, 1]) {
      P.detail.push([boxGeo(0.06, 0.1, 1.5, s * 0.96, 0.34, 0), COL.carbon]);
      P.light.push([boxGeo(0.02, 0.035, 1.2, s * 0.975, 0.32, 0.1), EV_CYAN]);
      P.paint.push(boxGeo(0.14, 0.07, 0.12, s * 0.79, 0.95, 0.66));
    }
  },
  // Volta Omega (T4): electric hypercar. A very low centre body between separate front
  // fender pods and tall rear haunch pods, a narrow teardrop cockpit with a roof scoop,
  // and venturi tunnels through each rear pod, framed in red light at the back
  omega(P) {
    const W = 2.0, R = 0.4 * WHEEL_SIZE, WZ = 1.42;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.37, x: 0.89, z: WZ, rim: 0x1c1e24, spokes: 14 });
    P.exhaust = [[-0.72, 0.64, -2.36], [0.72, 0.64, -2.36]];
    const top = [[2.24, 0.3], [2.22, 0.4], [1.8, 0.48], [1.1, 0.58], [0.7, 0.62], [-0.8, 0.7], [-1.8, 0.74], [-2.2, 0.72], [-2.24, 0.5], [-2.18, 0.3]];
    bodyShell(P, top, 0.26, WZ, R + 0.06, R, W - 0.1, 0.06);
    // fender pods: low rounded ones over the front wheels, tall haunches over the rear
    for (const s of [-1, 1]) {
      P.paint.push(profileGeo([[2.1, 0.42], [1.95, 0.62], [1.62, 0.78], [1.2, 0.8], [0.85, 0.7], [0.7, 0.5], [2.1, 0.42]], 0.44, 0.03, s * 0.75));
      P.paint.push(profileGeo([[-0.3, 0.5], [-0.6, 0.8], [-1.1, 0.96], [-1.8, 1.0], [-2.28, 0.94], [-2.3, 0.5]], 0.46, 0.03, s * 0.75));
    }
    P.paint.push(profileGeo([[1.1, 0.6], [0.45, 1.06], [-0.4, 1.1], [-1.5, 0.82], [-1.6, 0.74]], 1.0, 0.06));
    P.glass.push(profileGeo([[0.92, 0.68], [0.42, 1.03], [-0.38, 1.05], [-0.95, 0.84], [-1.0, 0.68]], 1.05, 0));
    P.glass.push(slabGeo(1.08, 0.64, 0.42, 1.1, 0.88, 0.02, 0.06));
    P.paint.push(boxGeo(0.26, 0.1, 0.5, 0, 1.14, -0.4));                     // roof scoop
    P.detail.push([boxGeo(0.2, 0.07, 0.03, 0, 1.14, -0.14), COL.grille]);
    // venturi tunnels: inlets on the haunch sides, exits in the pod tails ringed in red
    for (const s of [-1, 1]) {
      P.detail.push([profileGeo([[-0.6, 0.52], [-0.75, 0.8], [-1.25, 0.88], [-1.15, 0.52]], 0.05, 0, s * 0.985), COL.grille]);
      P.detail.push([boxGeo(0.32, 0.3, 0.05, s * 0.75, 0.66, -2.33), COL.grille]);
      P.light.push([boxGeo(0.4, 0.04, 0.04, s * 0.75, 0.84, -2.35), COL.red], [boxGeo(0.4, 0.04, 0.04, s * 0.75, 0.48, -2.35), COL.red]);
      P.light.push([boxGeo(0.04, 0.4, 0.04, s * 0.57, 0.66, -2.35), COL.red], [boxGeo(0.04, 0.4, 0.04, s * 0.93, 0.66, -2.35), COL.red]);
      P.light.push([boxGeo(0.24, 0.02, 0.02, s * 0.75, 0.66, -2.36), EV_CYAN]);
    }
    P.light.push([boxGeo(0.9, 0.03, 0.04, 0, 0.72, -2.27), COL.red]);       // thin centre lamp between the pods
    P.detail.push([boxGeo(0.4, 0.11, 0.03, 0, 0.56, -2.27), COL.plate], [boxGeo(1.7, 0.12, 0.3, 0, 0.3, -2.07), COL.carbon]);
    // nose: slim lamp slashes on the pods, a wide aperture between them, big splitter
    for (const s of [-1, 1]) {
      P.light.push([slabGeo(2.12, 0.46, 1.98, 0.6, 0.36, 0.015, 0.05, s * 0.75), EV_LAMP]);
      P.detail.push([boxGeo(0.3, 0.12, 0.04, s * 0.75, 0.36, 2.16), COL.grille]);
    }
    P.detail.push([boxGeo(0.9, 0.1, 0.04, 0, 0.34, 2.24), COL.grille], [boxGeo(1.96, 0.04, 0.38, 0, 0.25, 2.12), COL.carbon]);
    P.light.push([boxGeo(0.1, 0.1, 0.03, 0, 0.44, 2.25), EV_CYAN]);
    for (const s of [-1, 1]) {
      P.detail.push([boxGeo(0.06, 0.1, 1.5, s * 0.97, 0.3, 0), COL.carbon]);
      P.light.push([boxGeo(0.02, 0.04, 1.3, s * 0.985, 0.28, 0), EV_CYAN]);
      P.paint.push(boxGeo(0.12, 0.06, 0.1, s * 0.56, 0.78, 0.8));
    }
  },
  // ---- Tier 4 (Joshua 12-04): one flagship per make
  // Shinobi Raijin: time-attack coupe. Bolt-on arch flares, swan-neck wing on
  // tall end plates, front canards, big splitter, roof scoop, slit lamps
  raijin(P) {
    const W = 1.92, R = 0.4 * WHEEL_SIZE, WZ = 1.36;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0xb08d57, spokes: 6 });
    P.exhaust = [[-0.455, 0.42, -2.34], [0.455, 0.42, -2.34]];
    const top = [[2.15, 0.38], [2.13, 0.58], [1.95, 0.67], [1.05, 0.8], [0.75, 0.84], [-1.3, 0.9], [-1.95, 0.95], [-2.15, 0.9], [-2.17, 0.5], [-2.1, 0.36]];
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.05);
    P.paint.push(profileGeo([[0.8, 0.84], [0.12, 1.24], [-0.72, 1.26], [-1.5, 0.92], [-1.5, 0.84]], 1.46, 0.04));
    P.glass.push(profileGeo([[0.58, 0.92], [0.12, 1.19], [-0.28, 1.2], [-0.28, 0.92]], 1.49, 0));
    P.glass.push(profileGeo([[-0.4, 0.92], [-0.4, 1.2], [-0.72, 1.21], [-1.3, 0.96], [-1.3, 0.92]], 1.49, 0));
    P.glass.push(slabGeo(0.78, 0.87, 0.14, 1.27, 1.3, 0.02, 0.045));
    P.glass.push(slabGeo(-0.78, 1.28, -1.47, 0.95, 1.24, 0.02, 0.045));
    P.paint.push(boxGeo(0.34, 0.1, 0.42, 0, 1.3, -0.25));                    // roof scoop
    P.detail.push([boxGeo(0.26, 0.07, 0.03, 0, 1.31, -0.04), COL.grille]);
    for (const s of [-1, 1]) for (const z of [WZ, -WZ]) P.paint.push(archGeo(R + 0.12, 0.07, s * 0.9, R, z));   // flares
    // swan-neck wing: wide carbon blade hung from two necks, tall end plates
    P.detail.push([boxGeo(1.98, 0.045, 0.52, 0, 1.42, -2.0, -0.1), COL.carbon], [boxGeo(1.98, 0.03, 0.12, 0, 1.47, -2.24, -0.6), COL.carbon]);
    for (const s of [-1, 1]) {
      P.paint.push(boxGeo(0.05, 0.5, 0.72, s * 1.0, 1.3, -2.0));
      P.detail.push([boxGeo(0.05, 0.5, 0.1, s * 0.42, 1.2, -1.82, 0.35), COL.carbon]);
    }
    // nose: splitter, canards, intake, slit headlights
    P.detail.push([boxGeo(2.02, 0.04, 0.42, 0, 0.27, 2.08), COL.carbon]);
    for (const s of [-1, 1]) {
      P.detail.push([boxGeo(0.28, 0.025, 0.2, s * 0.84, 0.48, 2.0, 0.25), COL.carbon], [boxGeo(0.24, 0.025, 0.16, s * 0.84, 0.58, 1.96, 0.25), COL.carbon]);
      P.light.push([slabGeo(2.1, 0.6, 1.95, 0.66, 0.5, 0.02, 0.05, s * 0.58), COL.lamp]);
    }
    P.detail.push([boxGeo(1.2, 0.18, 0.04, 0, 0.44, 2.18), COL.grille]);
    for (const x of [-0.4, 0.4]) P.detail.push([slabGeo(1.6, 0.73, 1.15, 0.79, 0.36, 0.02, 0.05, x), COL.grille]);
    // tail (Joshua 12-04): four round lamps in dark bezels with a ring inside each, a dark
    // strip between the inner pair with a centre badge, plate below
    P.detail.push([boxGeo(0.34, 0.05, 0.03, 0, 0.76, -2.235), COL.lens], [boxGeo(0.07, 0.07, 0.03, 0, 0.76, -2.245), COL.chrome]);
    P.detail.push([boxGeo(0.5, 0.13, 0.03, 0, 0.55, -2.235), COL.plate]);
    // (Joshua 12-04: outer lamps full size, inner ones 80% of them, pairs close together, bottoms lined up)
    for (const [x, k] of [[-0.71, 1], [-0.455, 0.805], [0.455, 0.805], [0.71, 1]]) {
      const y = 0.625 + 0.125 * k;
      P.detail.push([cylGeo(0.125 * k, 0.04, x, y, -2.225, 'z', 20), COL.lens]);
      P.light.push([cylGeo(0.105 * k, 0.04, x, y, -2.24, 'z', 20), COL.red]);
      if (k < 1) P.light.push([cylGeo(0.058 * k, 0.04, x, y, -2.25, 'z', 18), 0xf08a24]);   // orange centre in the smaller lamps (Joshua 12-04)
      P.detail.push([new THREE.TorusGeometry(0.06 * k, 0.008, 4, 18).translate(x, y, -2.262), COL.lens]);
    }
    P.detail.push([boxGeo(1.6, 0.14, 0.3, 0, 0.32, -2.15), COL.carbon]);
    for (const x of [-0.6, -0.3, 0.3, 0.6]) P.detail.push([boxGeo(0.03, 0.18, 0.32, x, 0.3, -2.16), COL.trim]);
    // twin exhausts under the orange lamps (Joshua 12-12), raised clear of the diffuser
    for (const x of [-0.455, 0.455]) P.detail.push([cylGeo(0.08, 0.2, x, 0.42, -2.24, 'z', 12), COL.chrome], [cylGeo(0.058, 0.21, x, 0.42, -2.24, 'z', 10), COL.grille]);
    for (const s of [-1, 1]) {
      P.paint.push(boxGeo(0.18, 0.09, 0.14, s * 0.84, 0.97, 0.5));
      P.detail.push([boxGeo(0.07, 0.12, 1.5, s * 0.92, 0.33, 0), COL.carbon]);
      P.detail.push([boxGeo(0.012, 0.4, 0.012, s * 0.92, 0.66, 0.52), COL.trim], [boxGeo(0.012, 0.4, 0.012, s * 0.93, 0.68, -0.6), COL.trim]);
      P.detail.push([boxGeo(0.02, 0.18, 0.4, s * 0.93, 0.62, -0.92), COL.grille]);
    }
  },
  // Tempo Volta: mid-engine hypercar. Cab-forward teardrop canopy, louvred
  // engine deck, huge side intakes, split rear wing on twin pylons, Y lamps
  volta(P) {
    const W = 1.98, R = 0.4 * WHEEL_SIZE, WZ = 1.4;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.88, z: WZ, rim: 0x26232c, spokes: 10 });
    P.exhaust = [[-0.12, 0.62, -2.18], [0.12, 0.62, -2.18]];
    const top = [[2.2, 0.32], [2.18, 0.48], [1.8, 0.6], [1.0, 0.76], [0.5, 0.8], [-0.9, 0.86], [-1.8, 0.9], [-2.15, 0.86], [-2.2, 0.58], [-2.15, 0.32]];
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.06);
    P.paint.push(profileGeo([[1.05, 0.78], [0.35, 1.16], [-0.45, 1.18], [-1.6, 0.9], [-1.7, 0.85]], 1.36, 0.05));
    P.glass.push(profileGeo([[0.8, 0.86], [0.33, 1.12], [-0.4, 1.13], [-0.6, 0.86]], 1.39, 0));
    P.glass.push(slabGeo(1.02, 0.81, 0.33, 1.19, 1.22, 0.02, 0.045));
    // louvred engine deck
    for (let k = 0; k < 6; k++) P.detail.push([boxGeo(1.0, 0.025, 0.06, 0, 0.95 - k * 0.012, -0.85 - k * 0.14), COL.grille]);
    // split rear wing: two blades, each on its own pylon, gap in the middle
    for (const s of [-1, 1]) {
      P.detail.push([boxGeo(0.78, 0.04, 0.38, s * 0.52, 1.18, -1.95, -0.08), COL.carbon]);
      P.paint.push(boxGeo(0.06, 0.28, 0.26, s * 0.5, 1.02, -1.92));
      P.detail.push([boxGeo(0.04, 0.2, 0.42, s * 0.92, 1.12, -1.95), COL.carbon]);
    }
    // nose: race-car splitter, Y-shaped lamps, centre intake
    P.detail.push([boxGeo(1.9, 0.04, 0.3, 0, 0.27, 2.12), COL.carbon], [boxGeo(0.9, 0.14, 0.04, 0, 0.4, 2.2), COL.grille]);
    for (const s of [-1, 1]) {
      P.light.push([slabGeo(2.12, 0.5, 1.9, 0.6, 0.36, 0.02, 0.05, s * 0.62), COL.lamp]);
      P.light.push([boxGeo(0.04, 0.03, 0.26, s * 0.44, 0.56, 2.02), COL.lamp]);
    }
    // tail: thin twin lamp lines over a mesh panel, high centre exhausts
    P.detail.push([boxGeo(1.8, 0.3, 0.03, 0, 0.56, -2.205), COL.grille], [boxGeo(0.46, 0.12, 0.03, 0, 0.38, -2.21), COL.plate]);
    for (const s of [-1, 1]) P.light.push([boxGeo(0.62, 0.04, 0.04, s * 0.55, 0.74, -2.21), COL.red], [boxGeo(0.5, 0.03, 0.04, s * 0.6, 0.66, -2.21), COL.red]);
    for (const x of [-0.12, 0.12]) P.detail.push([cylGeo(0.07, 0.2, x, 0.62, -2.18, 'z', 10), COL.chrome], [cylGeo(0.05, 0.21, x, 0.62, -2.18, 'z', 8), COL.grille]);
    for (const s of [-1, 1]) {
      P.detail.push([boxGeo(0.02, 0.34, 0.6, s * 0.94, 0.6, -0.5), COL.grille]);       // side intake
      P.paint.push(boxGeo(0.16, 0.08, 0.12, s * 0.78, 0.95, 0.75));
      P.detail.push([boxGeo(0.06, 0.1, 1.4, s * 0.93, 0.32, 0), COL.carbon]);
    }
  },
  // Sand Lover Scorpion: desert-raid prototype. High ground clearance, giant
  // tyres in open arches, cab-forward roof with a scoop and light bar, spare
  // wheel on the rear deck, skid plates and mud flaps
  scorpion(P) {
    const W = 1.98, R = 0.47 * WHEEL_SIZE, WZ = 1.42;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.4, x: 0.86, z: WZ, rim: 0xf1efe9, spokes: 6 });
    P.exhaust = [[0.7, 0.62, -2.06]];
    const top = [[2.1, 0.66], [2.05, 0.94], [1.6, 1.03], [0.8, 1.12], [-1.6, 1.16], [-2.05, 1.12], [-2.1, 0.66]];
    bodyShell(P, top, 0.58, WZ, R + 0.1, R, W - 0.1, 0.05);
    P.paint.push(profileGeo([[0.85, 1.1], [0.3, 1.6], [-0.75, 1.62], [-1.05, 1.18], [-1.05, 1.1]], 1.52, 0.04));
    P.glass.push(profileGeo([[0.62, 1.18], [0.3, 1.52], [-0.72, 1.53], [-0.92, 1.18]], 1.55, 0));
    P.glass.push(slabGeo(0.84, 1.13, 0.3, 1.62, 1.38, 0.02, 0.045));
    for (const s of [-1, 1]) P.detail.push([slabGeo(0.1, 1.64, -0.7, 1.66, 0.08, 0.06, 0.02, s * 0.6), COL.carbon]);   // roof rails
    P.detail.push([cylGeo(0.07, 0.9, 0.82, 1.25, 0.6, 'y', 10), COL.carbon], [boxGeo(0.16, 0.1, 0.2, 0.82, 1.72, 0.6), COL.carbon]);   // snorkel
    P.detail.push([boxGeo(1.3, 0.1, 0.12, 0, 1.68, 0.3), COL.carbon]);        // light bar
    for (const x of [-0.45, -0.15, 0.15, 0.45]) P.light.push([cylGeo(0.06, 0.04, x, 1.68, 0.37, 'z', 12), COL.lamp]);
    // rear deck: spare wheel lying flat, strap
    P.detail.push([cylGeo(0.42, 0.24, 0, 1.3, -1.45, 'y', 18), COL.rubber], [cylGeo(0.26, 0.25, 0, 1.3, -1.45, 'y', 12), 0xf1efe9], [boxGeo(0.06, 0.03, 0.9, 0, 1.43, -1.45), COL.trim]);
    // nose: skid plate, tube bumper, round lamps
    P.detail.push([slabGeo(2.15, 0.62, 1.7, 0.48, 1.6, 0.04, 0, 0), 0x8f949e], [boxGeo(1.8, 0.08, 0.08, 0, 0.72, 2.14), COL.carbon]);
    P.detail.push([boxGeo(1.0, 0.16, 0.04, 0, 0.86, 2.08), COL.grille]);
    for (const s of [-1, 1]) {
      P.light.push([cylGeo(0.1, 0.04, s * 0.68, 0.9, 2.08, 'z', 14), COL.lamp]);
      P.light.push([boxGeo(0.14, 0.05, 0.04, s * 0.68, 0.74, 2.1), COL.amber]);
    }
    // tail: tall lamps, skid plate, mud flaps
    P.detail.push([boxGeo(1.7, 0.18, 0.1, 0, 0.66, -2.1), COL.carbon], [boxGeo(0.46, 0.12, 0.03, 0, 0.88, -2.105), COL.plate]);
    for (const s of [-1, 1]) {
      P.light.push([boxGeo(0.14, 0.3, 0.04, s * 0.84, 0.95, -2.105), COL.red]);
      P.detail.push([boxGeo(0.34, 0.3, 0.02, s * 0.84, 0.42, -WZ - 0.62), COL.carbon]);
      P.detail.push([boxGeo(0.02, 0.12, 2 * (WZ - R) - 0.4, s * 0.94, 0.66, 0), COL.carbon]);
      P.paint.push(boxGeo(0.16, 0.12, 0.12, s * 0.83, 1.26, 0.6));
      P.detail.push([boxGeo(0.012, 0.36, 0.012, s * 0.94, 0.9, 0.62), COL.trim], [boxGeo(0.012, 0.36, 0.012, s * 0.94, 0.9, -0.9), COL.trim]);
    }
  },
  // Patriot Rocket: widebody drag-muscle. Supercharger blower and scoop
  // through the hood, bolt-on black arch flares, fastback roof, ducktail,
  // quad round lamps in a big grille, wide tail lamp bar, side pipes
  rocket(P) {
    const W = 2.0, R = 0.42 * WHEEL_SIZE, WZ = 1.38;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.38, x: 0.88, z: WZ, rim: 0xc9ccd6, spokes: 5 });
    P.exhaust = [[-0.96, 0.32, -0.3], [0.96, 0.32, -0.3]];
    const top = [[2.15, 0.4], [2.15, 0.76], [2.0, 0.84], [0.7, 0.9], [0.5, 0.92], [-1.6, 0.96], [-2.05, 1.0], [-2.15, 0.94], [-2.15, 0.4]];
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.12, 0.05);
    P.paint.push(profileGeo([[0.55, 0.9], [0.0, 1.32], [-0.7, 1.34], [-1.75, 0.98], [-1.8, 0.94]], 1.5, 0.04));
    P.glass.push(profileGeo([[0.38, 0.98], [0.0, 1.27], [-0.62, 1.28], [-1.05, 1.06], [-1.05, 0.98]], 1.53, 0));
    P.glass.push(slabGeo(0.55, 0.92, 0.0, 1.34, 1.36, 0.02, 0.045));
    P.glass.push(slabGeo(-0.75, 1.33, -1.6, 1.02, 1.3, 0.02, 0.045));
    P.paint.push(slabGeo(-1.85, 1.0, -2.12, 1.08, 1.7, 0.05, 0.02));          // ducktail
    // blower + scoop through the hood
    P.detail.push([boxGeo(0.56, 0.2, 0.62, 0, 1.0, 1.25), COL.chrome]);
    for (let k = 0; k < 5; k++) P.detail.push([boxGeo(0.58, 0.02, 0.03, 0, 0.95 + k * 0.035, 1.56), COL.trim]);
    P.detail.push([boxGeo(0.62, 0.2, 0.42, 0, 1.2, 1.3), COL.carbon], [boxGeo(0.5, 0.12, 0.03, 0, 1.22, 1.52), COL.grille]);
    for (const s of [-1, 1]) for (const z of [WZ, -WZ]) P.detail.push([archGeo(R + 0.12, 0.075, s * 0.92, R, z), COL.carbon]);   // bolt-on flares
    // nose: big grille, quad round lamps, chin
    P.detail.push([boxGeo(1.5, 0.3, 0.04, 0, 0.6, 2.16), COL.grille], [boxGeo(1.9, 0.1, 0.14, 0, 0.38, 2.14), COL.carbon]);
    for (const x of [-0.6, -0.36, 0.36, 0.6]) P.light.push([cylGeo(0.09, 0.04, x, 0.62, 2.18, 'z', 14), COL.lamp]);
    // tail (Joshua 12-04, muscle-car style): a dark full-width panel; each side a long red
    // ring lamp split in two, with a pale strip inside each half; a small badge between
    P.detail.push([boxGeo(1.8, 0.22, 0.03, 0, 0.74, -2.215), COL.lens], [boxGeo(0.48, 0.13, 0.03, 0, 0.52, -2.22), COL.plate], [boxGeo(1.9, 0.1, 0.14, 0, 0.38, -2.2), COL.carbon]);
    P.detail.push([boxGeo(0.24, 0.045, 0.03, 0, 0.74, -2.228), 0x6a6e78]);
    for (const s of [-1, 1]) {
      const c = s * 0.5, W2 = 0.34, Hh = 0.08, z = -2.232;
      P.light.push([boxGeo(W2 * 2, 0.032, 0.03, c, 0.74 + Hh, z), COL.red], [boxGeo(W2 * 2, 0.032, 0.03, c, 0.74 - Hh, z), COL.red]);
      for (const e of [-1, 1]) P.light.push([boxGeo(0.032, Hh * 2 + 0.032, 0.03, c + e * W2, 0.74, z), COL.red]);
      P.detail.push([boxGeo(0.03, Hh * 2, 0.034, c, 0.74, -2.23), COL.trim]);                    // split in the middle
      for (const e of [-1, 1]) P.detail.push([boxGeo(W2 - 0.1, 0.034, 0.03, c + e * W2 / 2, 0.74, -2.231), 0xd9d6de]);   // pale inner strips
    }
    for (const s of [-1, 1]) {
      P.detail.push([cylGeo(0.06, 1.2, s * 0.98, 0.32, -0.1, 'z', 10), COL.chrome]);    // side pipes
      P.paint.push(boxGeo(0.16, 0.1, 0.14, s * 0.86, 1.02, 0.4));
      P.detail.push([boxGeo(0.012, 0.42, 0.012, s * 0.93, 0.68, 0.42), COL.trim], [boxGeo(0.015, 0.03, 0.12, s * 0.935, 0.8, -0.3), COL.chrome]);
      P.detail.push([boxGeo(0.02, 0.2, 0.3, s * 0.935, 0.66, -0.9), COL.grille]);
    }
  },
  // Pegasus: low wedge drift car with a big rear wing, gold rims
  drifter(P) {
    const W = 1.9, R = 0.4 * WHEEL_SIZE, WZ = 1.35;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.84, z: WZ, rim: 0xd9a441, spokes: 5 });
    P.exhaust = [[-0.35, 0.37, -2.32], [0.35, 0.37, -2.32]];
    const top = [[2.15, 0.42], [2.12, 0.62], [1.9, 0.72], [1.0, 0.86], [0.7, 0.9], [-1.2, 0.94], [-1.9, 0.98], [-2.15, 0.92], [-2.18, 0.55], [-2.12, 0.38]];
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.05);
    P.paint.push(profileGeo([[0.85, 0.86], [0.15, 1.3], [-0.8, 1.32], [-1.5, 0.94], [-1.5, 0.86]], 1.5, 0.04));
    // glass: side windows split by a pillar, windscreen, rear screen
    P.glass.push(profileGeo([[0.62, 0.95], [0.14, 1.24], [-0.25, 1.25], [-0.25, 0.95]], 1.53, 0));
    P.glass.push(profileGeo([[-0.38, 0.95], [-0.38, 1.25], [-0.76, 1.26], [-1.28, 0.99], [-1.28, 0.95]], 1.53, 0));
    P.glass.push(slabGeo(0.83, 0.9, 0.17, 1.32, 1.34, 0.02, 0.045));
    P.glass.push(slabGeo(-0.84, 1.34, -1.46, 0.98, 1.28, 0.02, 0.045));
    // wing: carbon blade on painted end plates and two struts
    P.paint.push(boxGeo(0.06, 0.42, 0.5, -0.92, 1.18, -1.95), boxGeo(0.06, 0.42, 0.5, 0.92, 1.18, -1.95));
    P.detail.push([boxGeo(1.86, 0.05, 0.48, 0, 1.36, -1.95, -0.08), COL.carbon], [boxGeo(1.86, 0.03, 0.14, 0, 1.4, -2.17, -0.5), COL.carbon]);
    for (const x of [-0.5, 0.5]) P.detail.push([boxGeo(0.06, 0.36, 0.2, x, 1.16, -1.9), COL.carbon]);
    // hood vents, splitter, side skirts, diffuser with fins
    for (const x of [-0.42, 0.42]) P.detail.push([slabGeo(1.5, 0.778, 1.1, 0.84, 0.32, 0.02, 0.05, x), COL.grille]);
    P.detail.push([boxGeo(1.96, 0.05, 0.34, 0, 0.29, 2.08), COL.carbon]);
    for (const s of [-1, 1]) P.detail.push([boxGeo(0.07, 0.12, 1.6, s * 0.95, 0.33, 0), COL.carbon]);
    P.detail.push([boxGeo(1.5, 0.12, 0.25, 0, 0.32, -2.15), COL.carbon]);
    for (const x of [-0.45, -0.15, 0.15, 0.45]) P.detail.push([boxGeo(0.03, 0.16, 0.3, x, 0.3, -2.15), COL.trim]);
    // nose: intake with a chrome bar, and angled headlights
    P.detail.push([boxGeo(1.1, 0.16, 0.04, 0, 0.47, 2.2), COL.grille], [boxGeo(1.0, 0.025, 0.05, 0, 0.47, 2.21), COL.chrome]);
    for (const x of [-0.62, 0.62]) {
      P.light.push([slabGeo(2.1, 0.63, 1.92, 0.715, 0.42, 0.02, 0.05, x), COL.lamp]);
      P.light.push([boxGeo(0.14, 0.06, 0.04, x * 1.32, 0.38, 2.19), COL.amber]);
    }
    // rear: tail lamps on a dark panel, plate, twin exhausts
    P.detail.push([boxGeo(1.6, 0.18, 0.03, 0, 0.72, -2.235), COL.lens], [boxGeo(0.5, 0.13, 0.03, 0, 0.5, -2.235), COL.plate]);
    for (const x of [-0.6, 0.6]) P.light.push([boxGeo(0.46, 0.11, 0.04, x, 0.72, -2.245), COL.red]);
    for (const x of [-0.35, 0.35]) P.detail.push([cylGeo(0.075, 0.22, x, 0.37, -2.2, 'z', 10), COL.chrome], [cylGeo(0.05, 0.23, x, 0.37, -2.2, 'z', 8), COL.grille]);
    // mirrors, door shut lines, side intakes
    for (const s of [-1, 1]) {
      P.paint.push(boxGeo(0.2, 0.1, 0.14, s * 0.86, 1.0, 0.55));
      P.detail.push([boxGeo(0.03, 0.08, 0.1, s * 0.86, 1.0, 0.475), COL.carbon]);
      P.detail.push([boxGeo(0.012, 0.42, 0.012, s * 0.953, 0.66, 0.56), COL.trim], [boxGeo(0.012, 0.42, 0.012, s * 0.953, 0.68, -0.6), COL.trim]);
      P.detail.push([boxGeo(0.02, 0.16, 0.36, s * 0.955, 0.62, -0.88), COL.grille]);
      P.detail.push([boxGeo(0.015, 0.03, 0.12, s * 0.955, 0.8, 0.2), COL.chrome]);   // door handle
    }
  },
  // Shinobi Minos: a compact 80s hatchback. Boxy body, pop-up headlamps
  // (raised), tall glasshouse with a big sloped rear glass, black lower band and
  // bumpers, full-width tail lamp strip, small roof spoiler, 8-spoke rims
  minos(P) {
    const W = 1.72, R = 0.34 * WHEEL_SIZE, WZ = 1.2;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.3, x: 0.78, z: WZ, rim: 0xd5d8de, spokes: 8 });
    P.exhaust = [[0.5, 0.34, -2.1]];
    const top = [[2.0, 0.4], [2.0, 0.62], [1.9, 0.7], [0.75, 0.8], [0.55, 0.81], [-1.55, 0.86], [-1.95, 0.86], [-2.0, 0.8], [-2.0, 0.38]];
    bodyShell(P, top, 0.3, WZ, R + 0.06, R, W - 0.1, 0.04);
    P.paint.push(profileGeo([[0.6, 0.81], [0.05, 1.3], [-0.85, 1.32], [-1.9, 0.9], [-1.9, 0.84]], 1.52, 0.03));
    // glass: thin pillars, big windows, and a large sloping rear glass
    P.glass.push(profileGeo([[0.42, 0.88], [0.05, 1.24], [-0.4, 1.25], [-0.4, 0.88]], 1.59, 0));
    P.glass.push(profileGeo([[-0.5, 0.88], [-0.5, 1.25], [-0.82, 1.26], [-1.45, 0.97], [-1.45, 0.88]], 1.59, 0));
    P.glass.push(slabGeo(0.58, 0.83, 0.03, 1.32, 1.4, 0.02, 0.04));
    P.glass.push(slabGeo(-0.9, 1.31, -1.86, 0.91, 1.46, 0.02, 0.04));
    P.paint.push(slabGeo(-0.82, 1.335, -1.02, 1.3, 1.34, 0.03, 0.035));   // little roof spoiler
    // pop-up headlamps, up
    for (const x of [-0.5, 0.5]) {
      P.paint.push(boxGeo(0.38, 0.14, 0.2, x, 0.8, 1.78));
      P.light.push([boxGeo(0.32, 0.09, 0.02, x, 0.8, 1.885), COL.lamp]);
    }
    // nose: grille slot, black bumper with amber corner lamps
    P.detail.push([boxGeo(0.9, 0.06, 0.04, 0, 0.56, 2.045), COL.grille], [boxGeo(1.74, 0.16, 0.12, 0, 0.42, 2.06), COL.carbon]);
    for (const x of [-0.7, 0.7]) P.light.push([boxGeo(0.2, 0.06, 0.04, x, 0.47, 2.125), COL.amber]);
    // tail: full-width lamp strip, black bumper, plate
    P.detail.push([boxGeo(1.62, 0.2, 0.03, 0, 0.68, -2.045), COL.lens], [boxGeo(1.74, 0.16, 0.12, 0, 0.42, -2.06), COL.carbon]);
    for (const x of [-0.56, 0.56]) P.light.push([boxGeo(0.44, 0.12, 0.04, x, 0.68, -2.055), COL.red], [boxGeo(0.12, 0.12, 0.04, x * 0.55, 0.68, -2.055), COL.amber]);
    P.detail.push([boxGeo(0.46, 0.12, 0.03, 0, 0.45, -2.13), COL.plate]);
    P.detail.push([cylGeo(0.045, 0.16, 0.5, 0.34, -2.04, 'z', 8), COL.chrome]);
    // two-tone: black lower band down each side; mirrors, door line, handle
    for (const s of [-1, 1]) {
      P.detail.push([boxGeo(0.02, 0.2, 2 * (WZ - R) - 0.12, s * 0.857, 0.42, 0), COL.carbon]);   // sill between the arches
      P.paint.push(boxGeo(0.14, 0.09, 0.12, s * 0.83, 0.92, 0.45));
      P.detail.push([boxGeo(0.012, 0.42, 0.012, s * 0.856, 0.66, 0.5), COL.trim], [boxGeo(0.012, 0.4, 0.012, s * 0.856, 0.66, -0.48), COL.trim]);
      P.detail.push([boxGeo(0.015, 0.03, 0.12, s * 0.858, 0.76, -0.36), COL.chrome]);
    }
  },
  // Shinobi Kuruma: a boxy, high-powered coupe. Square shoulders, box flares,
  // bonnet vent, mesh grille, quad round tail lamps, mini boot spoiler
  kuruma(P) {
    const W = 1.94, R = 0.39 * WHEEL_SIZE, WZ = 1.38;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0x4a4752, spokes: 6 });
    P.exhaust = [[0.6, 0.36, -2.3]];
    const top = [[2.22, 0.42], [2.22, 0.66], [2.04, 0.75], [0.75, 0.84], [0.48, 0.86], [-1.6, 0.9], [-2.14, 0.95], [-2.22, 0.93], [-2.24, 0.6], [-2.2, 0.38]];
    bodyShell(P, top, 0.31, WZ, R + 0.07, R, W - 0.12, 0.04);
    P.paint.push(profileGeo([[0.62, 0.86], [0.02, 1.3], [-1.0, 1.32], [-1.62, 0.98], [-1.62, 0.9]], 1.52, 0.03));
    P.glass.push(profileGeo([[0.44, 0.94], [0.02, 1.25], [-0.42, 1.26], [-0.42, 0.94]], 1.55, 0));
    P.glass.push(profileGeo([[-0.54, 0.94], [-0.54, 1.26], [-0.98, 1.27], [-1.4, 1.0], [-1.4, 0.94]], 1.55, 0));
    P.glass.push(slabGeo(0.6, 0.88, 0.0, 1.32, 1.36, 0.02, 0.04));
    P.glass.push(slabGeo(-1.04, 1.32, -1.58, 0.98, 1.3, 0.02, 0.04));
    // box flares over all four wheels
    for (const s of [-1, 1]) for (const z of [-WZ, WZ]) P.paint.push(boxFlareGeo(z, 1.1, 0.6, 0.9, R, 0.12, s * ((W - 0.12) / 2 - 0.06)));   // outer face flush with the body side (Joshua 12-12)
    // bonnet vent and a power bulge
    P.paint.push(slabGeo(1.7, 0.765, 0.9, 0.825, 0.7, 0.04, 0.04));
    P.detail.push([slabGeo(1.55, 0.785, 1.2, 0.81, 0.5, 0.02, 0.07), COL.grille]);
    // mini spoiler: a short blade close to the boot lid on two stubby posts
    for (const x of [-0.6, 0.6]) P.detail.push([boxGeo(0.06, 0.12, 0.12, x, 1.0, -2.0), COL.carbon]);
    P.paint.push(boxGeo(1.6, 0.04, 0.28, 0, 1.07, -2.0, -0.12));
    // nose: mesh grille, square lamps, deep bumper intake, lip
    P.detail.push([boxGeo(0.9, 0.16, 0.04, 0, 0.6, 2.27), COL.grille]);
    for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) P.detail.push([boxGeo(0.02, 0.15, 0.05, x, 0.6, 2.275), 0x3a3442]);
    P.detail.push([boxGeo(1.5, 0.15, 0.04, 0, 0.42, 2.27), COL.grille], [boxGeo(1.9, 0.05, 0.25, 0, 0.3, 2.16), COL.carbon]);
    for (const x of [-0.7, 0.7]) {
      P.detail.push([boxGeo(0.36, 0.14, 0.04, x, 0.6, 2.265), COL.chrome]);
      P.light.push([boxGeo(0.32, 0.1, 0.05, x, 0.6, 2.27), COL.lamp]);
    }
    // rear: quad round lamps, plate, big single exhaust, diffuser
    P.detail.push([boxGeo(1.7, 0.22, 0.03, 0, 0.74, -2.245), COL.lens], [boxGeo(0.5, 0.13, 0.03, 0, 0.52, -2.24), COL.plate]);
    for (const x of [-0.7, -0.42, 0.42, 0.7]) {
      P.detail.push([cylGeo(0.11, 0.04, x, 0.74, -2.255, 'z', 16), COL.chrome]);
      P.light.push([cylGeo(0.09, 0.05, x, 0.74, -2.26, 'z', 16), COL.red]);
    }
    P.detail.push([cylGeo(0.09, 0.24, 0.6, 0.36, -2.22, 'z', 12), COL.chrome], [cylGeo(0.065, 0.25, 0.6, 0.36, -2.22, 'z', 10), COL.grille]);
    P.detail.push([boxGeo(1.2, 0.08, 0.2, -0.15, 0.3, -2.14), COL.carbon]);
    // mirrors, skirts, door lines, handles
    for (const s of [-1, 1]) {
      P.paint.push(boxGeo(0.2, 0.1, 0.14, s * 0.86, 1.0, 0.45));
      P.detail.push([boxGeo(0.07, 0.11, 1.5, s * 0.92, 0.33, 0), COL.carbon]);
      P.detail.push([boxGeo(0.012, 0.42, 0.012, s * 0.912, 0.64, 0.52), COL.trim], [boxGeo(0.012, 0.42, 0.012, s * 0.912, 0.66, -0.6), COL.trim]);
      P.detail.push([boxGeo(0.015, 0.03, 0.12, s * 0.915, 0.8, -0.4), COL.chrome]);
    }
  },
  // Tempo Mallardo: a sharp, angular mid-engine wedge with a louvred engine
  // cover, big black side intakes, thin lamps and a small lip spoiler
  mallardo(P) {
    const W = 1.96, R = 0.37 * WHEEL_SIZE, WZ = 1.32;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.85, z: WZ, rim: 0x9a9ca6, spokes: 5 });
    P.exhaust = [[-0.3, 0.42, -2.27], [0.3, 0.42, -2.27]];
    const top = [[2.15, 0.36], [2.13, 0.5], [1.85, 0.6], [0.8, 0.76], [-1.7, 0.86], [-2.08, 0.9], [-2.18, 0.86], [-2.2, 0.5], [-2.15, 0.32]];
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.04);
    P.paint.push(profileGeo([[0.82, 0.76], [0.1, 1.15], [-0.55, 1.17], [-1.8, 0.9], [-1.8, 0.84]], 1.5, 0.03));
    P.glass.push(profileGeo([[0.62, 0.82], [0.1, 1.1], [-0.5, 1.12], [-0.9, 0.96], [-0.9, 0.82]], 1.53, 0));
    P.glass.push(slabGeo(0.8, 0.78, 0.08, 1.17, 1.34, 0.02, 0.04));
    for (let k = 0; k < 6; k++) {                                  // engine cover louvres
      const t = 0.12 + k * 0.13, z = -0.55 - 1.25 * t, y = 1.17 - 0.27 * t + 0.04;
      P.detail.push([boxGeo(1.0, 0.025, 0.07, 0, y, z), COL.grille]);
    }
    P.paint.push(slabGeo(-1.95, 0.9, -2.18, 0.93, 1.7, 0.04, 0.02));   // lip spoiler
    // nose: three intakes, splitter, thin slanted lamps
    for (const x of [-0.62, 0.62]) {
      P.detail.push([boxGeo(0.5, 0.14, 0.04, x, 0.42, 2.2), COL.grille]);
      P.light.push([slabGeo(2.02, 0.55, 1.75, 0.62, 0.42, 0.02, 0.07, x), COL.lamp]);
    }
    P.detail.push([boxGeo(0.56, 0.1, 0.04, 0, 0.4, 2.2), COL.grille], [boxGeo(1.92, 0.04, 0.22, 0, 0.29, 2.1), COL.carbon]);
    // tail: dark band with thin lamps, mesh, diffuser, twin exhausts
    P.detail.push([boxGeo(1.8, 0.16, 0.03, 0, 0.74, -2.25), COL.lens], [boxGeo(1.2, 0.14, 0.03, 0, 0.54, -2.25), COL.grille]);
    for (const x of [-0.6, 0.6]) P.light.push([boxGeo(0.55, 0.05, 0.04, x, 0.76, -2.26), COL.red]);
    P.detail.push([boxGeo(1.4, 0.08, 0.25, 0, 0.3, -2.12), COL.carbon]);
    for (const x of [-0.3, 0.3]) P.detail.push([cylGeo(0.06, 0.2, x, 0.42, -2.22, 'z', 10), COL.chrome], [cylGeo(0.04, 0.21, x, 0.42, -2.22, 'z', 8), COL.grille]);
    for (const s of [-1, 1]) {
      P.detail.push([profileGeo([[-0.35, 0.45], [-0.35, 0.7], [-1.05, 0.8], [-0.95, 0.45]], 0.03, 0, s * 0.942), COL.grille]);   // side intake, flat on the body
      P.paint.push(boxGeo(0.2, 0.08, 0.14, s * 0.86, 0.92, 0.45));
      P.detail.push([boxGeo(0.06, 0.1, 1.4, s * 0.92, 0.32, 0.1), COL.carbon]);
      P.detail.push([boxGeo(0.012, 0.36, 0.012, s * 0.972, 0.6, 0.62), COL.trim]);
    }
  },
  // Tempo Zeno: a wind-tunnel hypercar. Race-car nose ridge between two hood
  // scoops, narrow canopy, huge side intakes, louvred tail, round lamps in mesh
  zeno(P) {
    const W = 2.0, R = 0.38 * WHEEL_SIZE, WZ = 1.42;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0x3a3742, spokes: 5 });
    P.exhaust = [[-0.2, 0.5, -2.45], [0.2, 0.5, -2.45]];
    const top = [[2.3, 0.34], [2.28, 0.46], [2.0, 0.56], [1.2, 0.7], [0.9, 0.74], [-1.6, 0.88], [-2.2, 0.94], [-2.34, 0.9], [-2.36, 0.55], [-2.3, 0.32]];
    bodyShell(P, top, 0.27, WZ, R + 0.06, R, W - 0.1, 0.05);
    // nose ridge and the scoops either side of it
    P.paint.push(profileGeo([[2.32, 0.38], [2.3, 0.58], [2.0, 0.67], [1.15, 0.79], [1.15, 0.6]], 0.56, 0.04));
    for (const x of [-0.6, 0.6]) {
      P.detail.push([slabGeo(2.12, 0.53, 1.45, 0.65, 0.26, 0.02, 0.06, x * 0.68), COL.grille]);   // scoops sit inside the fender humps (12-12)
      P.light.push([slabGeo(1.42, 0.66, 1.18, 0.7, 0.26, 0.02, 0.07, x * 1.25), COL.lamp]);
      P.detail.push([boxGeo(0.5, 0.14, 0.04, x * 1.05, 0.42, 2.36), COL.grille]);
    }
    P.detail.push([boxGeo(2.0, 0.04, 0.26, 0, 0.27, 2.2), COL.carbon]);
    // canopy
    P.paint.push(profileGeo([[0.95, 0.74], [0.25, 1.14], [-0.5, 1.16], [-1.4, 0.94], [-1.4, 0.88]], 1.36, 0.05));
    P.glass.push(profileGeo([[0.75, 0.8], [0.25, 1.09], [-0.45, 1.1], [-0.85, 0.97], [-0.85, 0.8]], 1.47, 0));
    P.glass.push(slabGeo(0.93, 0.76, 0.24, 1.16, 1.22, 0.02, 0.05));
    for (let k = 0; k < 5; k++) P.detail.push([boxGeo(1.1, 0.025, 0.07, 0, 0.93 + k * 0.012, -1.55 - k * 0.13), COL.grille]);
    P.paint.push(slabGeo(-2.05, 0.94, -2.34, 1.0, 1.8, 0.04, 0.02));   // ducktail
    // tail: mesh with two round lamps a side, centre exhausts, diffuser
    P.detail.push([boxGeo(1.7, 0.3, 0.03, 0, 0.62, -2.415), COL.grille], [boxGeo(1.5, 0.1, 0.25, 0, 0.29, -2.25), COL.carbon]);
    for (const x of [-0.78, -0.52, 0.52, 0.78]) {
      P.detail.push([cylGeo(0.095, 0.04, x, 0.76, -2.42, 'z', 14), COL.chrome]);
      P.light.push([cylGeo(0.075, 0.05, x, 0.76, -2.425, 'z', 14), COL.red]);
    }
    for (const x of [-0.2, 0.2]) P.detail.push([cylGeo(0.07, 0.2, x, 0.5, -2.37, 'z', 10), COL.chrome], [cylGeo(0.05, 0.21, x, 0.5, -2.37, 'z', 8), COL.grille]);
    for (const s of [-1, 1]) {
      P.detail.push([profileGeo([[-0.3, 0.42], [-0.3, 0.74], [-1.1, 0.84], [-1.1, 0.42]], 0.02, 0, s * 1.01), COL.grille]);
      P.detail.push([boxGeo(0.03, 0.03, 0.2, s * 0.82, 0.86, 0.5), COL.carbon]);
      P.paint.push(boxGeo(0.16, 0.08, 0.14, s * 0.9, 0.88, 0.42));
      P.detail.push([boxGeo(0.06, 0.1, 1.5, s * 0.97, 0.3, 0), COL.carbon]);
    }
  },
  // Tempo Donza: a bubble-canopy brute. Long tail, tall rear wing, roof scoop,
  // clustered round headlamps, and four exhausts in a round centre outlet
  donza(P) {
    const W = 1.98, R = 0.38 * WHEEL_SIZE, WZ = 1.45;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0xc9ccd6, spokes: 7 });
    P.exhaust = [[0, 0.62, -2.52], [-0.12, 0.5, -2.52], [0.12, 0.5, -2.52], [0, 0.38, -2.52]];
    const top = [[2.25, 0.36], [2.24, 0.5], [2.0, 0.6], [1.1, 0.72], [0.85, 0.74], [-1.4, 0.84], [-2.2, 0.86], [-2.42, 0.82], [-2.44, 0.5], [-2.38, 0.34]];
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.05);
    P.paint.push(profileGeo([[0.95, 0.74], [0.35, 1.08], [-0.3, 1.16], [-1.2, 1.0], [-1.9, 0.86], [-1.9, 0.82]], 1.2, 0.06));
    P.glass.push(profileGeo([[0.8, 0.8], [0.35, 1.04], [-0.3, 1.12], [-0.95, 1.0], [-0.95, 0.82]], 1.34, 0));
    P.glass.push(slabGeo(0.93, 0.76, 0.33, 1.1, 1.1, 0.02, 0.06));
    // roof scoop
    P.paint.push(boxGeo(0.3, 0.14, 0.5, 0, 1.24, -0.45));
    P.detail.push([boxGeo(0.24, 0.09, 0.03, 0, 1.25, -0.19), COL.grille]);
    // nose: centre intake, three round lamps a side, splitter
    P.detail.push([boxGeo(0.7, 0.16, 0.04, 0, 0.42, 2.31), COL.grille], [boxGeo(1.96, 0.04, 0.24, 0, 0.28, 2.16), COL.carbon]);
    for (const s of [-1, 1]) for (const dx of [-0.13, 0, 0.13]) {
      P.detail.push([cylGeo(0.07, 0.04, s * 0.66 + dx, 0.46, 2.3, 'z', 12), COL.chrome]);
      P.light.push([cylGeo(0.055, 0.05, s * 0.66 + dx, 0.46, 2.305, 'z', 12), COL.lamp]);
    }
    for (const x of [-0.6, 0.6]) P.detail.push([slabGeo(1.9, 0.62, 1.4, 0.69, 0.24, 0.02, 0.06, x * 0.68), COL.grille]);   // inside the fender humps (12-12)
    // tall rear wing
    for (const x of [-0.55, 0.55]) P.detail.push([boxGeo(0.06, 0.42, 0.12, x, 1.06, -2.15), COL.carbon]);
    P.detail.push([boxGeo(1.8, 0.05, 0.4, 0, 1.28, -2.15, -0.08), COL.carbon]);
    P.paint.push(boxGeo(0.05, 0.3, 0.45, -0.92, 1.24, -2.15), boxGeo(0.05, 0.3, 0.45, 0.92, 1.24, -2.15));
    // tail: round lamps, round quad-exhaust outlet, diffuser
    P.detail.push([boxGeo(1.8, 0.26, 0.03, 0, 0.62, -2.495), COL.lens]);
    for (const x of [-0.84, -0.62, 0.62, 0.84]) {
      P.detail.push([cylGeo(0.095, 0.04, x, 0.66, -2.5, 'z', 14), COL.chrome]);
      P.light.push([cylGeo(0.075, 0.05, x, 0.66, -2.505, 'z', 14), COL.red]);
    }
    P.detail.push([cylGeo(0.25, 0.04, 0, 0.5, -2.49, 'z', 20), COL.grille]);
    for (const [x, y] of [[0, 0.62], [-0.12, 0.5], [0.12, 0.5], [0, 0.38]]) P.detail.push([cylGeo(0.055, 0.1, x, y, -2.5, 'z', 10), COL.chrome]);
    P.detail.push([boxGeo(1.5, 0.08, 0.22, 0, 0.3, -2.34), COL.carbon]);
    for (const s of [-1, 1]) {
      P.detail.push([profileGeo([[-0.2, 0.42], [-0.2, 0.7], [-0.75, 0.78], [-0.75, 0.42]], 0.02, 0, s * 1.0), COL.grille]);
      P.detail.push([boxGeo(0.03, 0.03, 0.22, s * 0.72, 0.84, 0.6), COL.carbon]);
      P.paint.push(boxGeo(0.16, 0.08, 0.14, s * 0.8, 0.86, 0.5));
      P.detail.push([boxGeo(0.06, 0.1, 1.6, s * 0.97, 0.3, 0), COL.carbon]);
    }
  },
  // Sand Lover Oasis: an open dune buggy. Low tub, tube roll cage, exposed rear
  // engine, roof light pod, tube bumpers and big off-road tyres
  oasis(P) {
    const R = 0.48 * WHEEL_SIZE, WZ = 1.25;
    P.wheel = wheelSpec({ r: R, w: 0.42, x: 0.92, z: WZ, rim: 0xe8e4da, spokes: 6 });
    P.exhaust = [[0.3, 0.98, -1.85]];
    P.paint.push(profileGeo([[1.9, 0.5], [1.85, 0.75], [1.2, 0.86], [-1.2, 0.86], [-1.75, 0.8], [-1.85, 0.5], [-1.6, 0.35], [1.6, 0.35]], 1.18, 0.05));   // tub 1.18 wide (was 1.3) so the tyres clear it (12-12)
    // seats
    for (const x of [-0.3, 0.3]) P.detail.push([boxGeo(0.44, 0.12, 0.5, x, 0.92, -0.25), COL.carbon], [boxGeo(0.44, 0.55, 0.1, x, 1.15, -0.5), COL.carbon]);
    // roll cage
    const bar = (z1, y1, z2, y2, x) => P.detail.push([slabGeo(z1, y1, z2, y2, 0.07, 0.07, 0, x), 0x2a2630]);
    for (const x of [-0.6, 0.6]) {
      bar(0.8, 0.86, 0.25, 1.72, x);        // front pillars
      bar(0.25, 1.72, -0.6, 1.76, x);       // roof rails
      bar(-0.6, 1.76, -0.62, 0.86, x);      // main hoop legs
      bar(-0.6, 1.76, -1.55, 0.9, x * 0.75); // rear braces
    }
    P.detail.push([boxGeo(1.27, 0.07, 0.07, 0, 1.72, 0.25), 0x2a2630], [boxGeo(1.27, 0.07, 0.07, 0, 1.76, -0.6), 0x2a2630]);
    // light pod on the cage
    P.detail.push([boxGeo(0.9, 0.12, 0.1, 0, 1.82, 0.22), COL.carbon]);
    for (const x of [-0.3, 0, 0.3]) P.light.push([cylGeo(0.06, 0.04, x, 1.82, 0.28, 'z', 10), COL.lamp]);
    // exposed engine at the back, with an upswept exhaust
    P.detail.push([boxGeo(0.8, 0.36, 0.6, 0, 1.03, -1.3), 0x6f6c78], [boxGeo(0.6, 0.06, 0.5, 0, 1.24, -1.3), COL.chrome]);
    for (const x of [-0.2, 0.2]) P.detail.push([cylGeo(0.07, 0.18, x, 1.32, -1.1, 'y', 8), COL.chrome]);
    P.detail.push([cylGeo(0.06, 0.6, 0.3, 0.98, -1.6, 'z', 8), COL.chrome]);
    // nose lamps, tube bumpers, side nerf bars
    for (const x of [-0.42, 0.42]) P.light.push([boxGeo(0.22, 0.1, 0.04, x, 0.68, 1.93), COL.lamp]);
    P.detail.push([cylGeo(0.045, 1.4, 0, 0.5, 2.0, 'x', 8), COL.chrome], [cylGeo(0.045, 1.3, 0, 0.55, -1.95, 'x', 8), COL.chrome]);
    for (const x of [-0.75, 0.75]) P.detail.push([cylGeo(0.04, 1.5, x, 0.45, 0, 'z', 8), COL.carbon]);
    for (const x of [-0.6, 0.6]) P.light.push([boxGeo(0.12, 0.12, 0.04, x, 0.7, -1.92), COL.red]);
  },
  // Sand Lover Dune: a raised rally hatch. Roof scoop, bonnet light pod, big
  // hatch wing, flared arches, mud flaps, gold rims, door roundels
  dune(P) {
    const W = 1.86, R = 0.42 * WHEEL_SIZE, WZ = 1.28;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0xe8b547, spokes: 5 });
    P.exhaust = [[0.55, 0.44, -2.1]];
    const top = [[2.0, 0.48], [2.0, 0.78], [1.85, 0.88], [0.95, 0.98], [0.7, 1.0], [-1.75, 1.04], [-1.95, 1.0], [-1.98, 0.48]];
    bodyShell(P, top, 0.4, WZ, R + 0.07, R, W - 0.1, 0.05);
    P.paint.push(profileGeo([[0.75, 1.0], [0.15, 1.52], [-1.55, 1.55], [-1.85, 1.1], [-1.85, 1.02]], 1.6, 0.05));
    P.glass.push(profileGeo([[0.56, 1.07], [0.15, 1.45], [-0.4, 1.47], [-0.4, 1.07]], 1.71, 0));
    P.glass.push(profileGeo([[-0.52, 1.07], [-0.52, 1.47], [-1.45, 1.49], [-1.62, 1.15], [-1.62, 1.07]], 1.71, 0));
    P.glass.push(slabGeo(0.73, 1.02, 0.17, 1.54, 1.44, 0.02, 0.05));
    P.glass.push(slabGeo(-1.62, 1.55, -1.9, 1.12, 1.38, 0.02, 0.05));
    // roof scoop and hatch wing
    P.paint.push(boxGeo(0.4, 0.1, 0.45, 0, 1.66, 0.0));
    P.detail.push([boxGeo(0.34, 0.06, 0.03, 0, 1.66, 0.23), COL.grille]);
    for (const x of [-0.6, 0.6]) P.detail.push([boxGeo(0.05, 0.16, 0.12, x, 1.66, -1.62), COL.carbon]);
    P.paint.push(boxGeo(1.62, 0.05, 0.36, 0, 1.75, -1.66, -0.1));
    // bonnet light pod: four round lamps on a black bar
    P.detail.push([boxGeo(1.25, 0.16, 0.08, 0, 1.0, 1.84), COL.carbon]);
    for (const x of [-0.45, -0.15, 0.15, 0.45]) P.light.push([cylGeo(0.065, 0.04, x, 1.0, 1.89, 'z', 12), COL.lamp]);
    P.detail.push([slabGeo(1.5, 0.92, 1.1, 0.96, 0.5, 0.02, 0.06), COL.grille]);
    // nose: grille, lamps, skid plate; flares and mud flaps
    P.detail.push([boxGeo(0.8, 0.16, 0.04, 0, 0.7, 2.06), COL.grille]);
    for (const x of [-0.64, 0.64]) P.light.push([boxGeo(0.3, 0.13, 0.04, x, 0.7, 2.06), COL.lamp]);
    P.detail.push([boxGeo(1.5, 0.05, 0.5, 0, 0.42, 1.88, 0.25), 0x8d8a95]);
    for (const s of [-1, 1]) {
      for (const z of [-WZ, WZ]) P.detail.push([archGeo(R + 0.12, 0.06, s * 0.9, R, z), COL.carbon]);
      for (const z of [WZ - 0.6, -WZ - 0.6]) P.detail.push([boxGeo(0.36, 0.38, 0.03, s * 0.78, 0.34, z), COL.carbon]);
      P.paint.push(boxGeo(0.2, 0.12, 0.12, s * 0.92, 1.18, 0.6));
      P.detail.push([boxGeo(0.012, 0.44, 0.012, s * 0.935, 0.76, 0.55), COL.trim], [boxGeo(0.012, 0.44, 0.012, s * 0.935, 0.76, -0.5), COL.trim]);
    }
    // tail
    for (const x of [-0.66, 0.66]) P.light.push([boxGeo(0.28, 0.16, 0.04, x, 0.86, -2.04), COL.red]);
    P.detail.push([boxGeo(0.5, 0.13, 0.03, 0, 0.62, -2.04), COL.plate], [cylGeo(0.06, 0.24, 0.55, 0.44, -2.0, 'z', 8), COL.chrome]);
  },
  // Patriot Buck: a 60s fastback. Long bonnet with a scoop, chrome bumpers,
  // round lamps, triple-bar tail lamps, side pipes, wire-look rims, roundels
  buck(P) {
    const W = 1.84, R = 0.37 * WHEEL_SIZE, WZ = 1.32;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.3, x: 0.82, z: WZ, rim: 0xd5d8de, spokes: 12 });
    P.exhaust = [[-0.86, 0.34, -0.9], [0.86, 0.34, -0.9]];
    const top = [[2.15, 0.42], [2.12, 0.7], [1.9, 0.78], [0.55, 0.84], [-1.5, 0.86], [-2.05, 0.86], [-2.12, 0.8], [-2.15, 0.4]];
    bodyShell(P, top, 0.32, WZ, R + 0.07, R, W - 0.1, 0.07);
    P.paint.push(profileGeo([[0.5, 0.84], [0.05, 1.22], [-0.5, 1.24], [-1.65, 0.9], [-1.65, 0.86]], 1.42, 0.06));
    P.glass.push(profileGeo([[0.34, 0.92], [0.05, 1.17], [-0.48, 1.18], [-0.95, 0.96], [-0.95, 0.92]], 1.55, 0));
    P.glass.push(slabGeo(0.48, 0.86, 0.04, 1.24, 1.26, 0.02, 0.06));
    P.glass.push(slabGeo(-0.55, 1.25, -1.58, 0.92, 1.16, 0.02, 0.06));
    // bonnet scoop
    P.paint.push(boxGeo(0.42, 0.1, 0.5, 0, 0.9, 1.1));
    P.detail.push([boxGeo(0.34, 0.06, 0.03, 0, 0.9, 1.36), COL.grille]);
    // nose: chrome bumper, framed grille, round lamps
    P.detail.push([boxGeo(1.86, 0.09, 0.1, 0, 0.42, 2.25), COL.chrome], [boxGeo(1.86, 0.09, 0.1, 0, 0.42, -2.25), COL.chrome]);
    P.detail.push([boxGeo(1.1, 0.24, 0.04, 0, 0.62, 2.23), COL.grille], [boxGeo(1.14, 0.03, 0.05, 0, 0.75, 2.23), COL.chrome], [boxGeo(1.14, 0.03, 0.05, 0, 0.49, 2.23), COL.chrome]);
    P.detail.push([boxGeo(0.12, 0.08, 0.05, 0, 0.62, 2.24), COL.chrome]);
    for (const x of [-0.66, 0.66]) {
      P.detail.push([cylGeo(0.12, 0.04, x, 0.64, 2.22, 'z', 16), COL.chrome]);
      P.light.push([cylGeo(0.1, 0.05, x, 0.64, 2.225, 'z', 16), COL.lamp]);
    }
    // tail: triple-bar lamps, plate
    for (const s of [-1, 1]) for (const dx of [0.5, 0.6, 0.7]) P.light.push([boxGeo(0.06, 0.15, 0.04, s * dx, 0.64, -2.23), COL.red]);
    P.detail.push([boxGeo(0.5, 0.13, 0.03, 0, 0.6, -2.225), COL.plate]);
    for (const s of [-1, 1]) {
      P.detail.push([cylGeo(0.06, 1.3, s * 0.86, 0.34, -0.2, 'z', 10), COL.chrome]);      // side pipe
      P.detail.push([cylGeo(0.05, 0.03, s * 0.84, 0.98, 0.42, 'x', 10), COL.chrome]);     // round mirror
      P.detail.push([boxGeo(0.012, 0.38, 0.012, s * 0.945, 0.68, 0.42), COL.trim], [boxGeo(0.015, 0.03, 0.12, s * 0.947, 0.8, -0.7), COL.chrome]);
    }
  },
  // Patriot Eagle: a low, wide endurance racer. Flying buttresses, hood vent,
  // twin stripes nose to tail, big round tail lamps, centre exhausts
  eagle(P) {
    const W = 2.0, R = 0.38 * WHEEL_SIZE, WZ = 1.4;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0x3a3742, spokes: 6 });
    P.exhaust = [[-0.16, 0.5, -2.36], [0.16, 0.5, -2.36]];
    const top = [[2.2, 0.38], [2.18, 0.52], [1.95, 0.62], [1.0, 0.74], [0.75, 0.76], [-1.6, 0.9], [-2.15, 0.98], [-2.26, 0.94], [-2.28, 0.55], [-2.22, 0.34]];
    bodyShell(P, top, 0.27, WZ, R + 0.06, R, W - 0.1, 0.05);
    P.paint.push(profileGeo([[0.8, 0.76], [0.15, 1.12], [-0.55, 1.13], [-0.9, 1.0], [-0.9, 0.86]], 1.4, 0.04));
    for (const x of [-0.62, 0.62]) P.paint.push(profileGeo([[-0.55, 1.13], [-0.62, 1.13], [-1.95, 0.97], [-1.95, 0.9], [-0.9, 0.88]], 0.14, 0.02, x));
    P.glass.push(profileGeo([[0.62, 0.82], [0.15, 1.07], [-0.5, 1.08], [-0.8, 0.96], [-0.8, 0.82]], 1.49, 0));
    P.glass.push(slabGeo(0.78, 0.78, 0.13, 1.13, 1.3, 0.02, 0.05));
    P.glass.push(boxGeo(0.9, 0.16, 0.02, 0, 1.0, -0.94));
    // (built-in stripes removed 12-12, Joshua: stripes come from the Garage only)
    P.detail.push([slabGeo(1.55, 0.67, 1.15, 0.72, 0.8, 0.02, 0.075), COL.grille]);
    // nose
    for (const x of [-0.66, 0.66]) P.light.push([slabGeo(2.12, 0.55, 1.9, 0.61, 0.38, 0.02, 0.07, x), COL.lamp]);
    P.detail.push([boxGeo(1.2, 0.14, 0.04, 0, 0.42, 2.26), COL.grille], [boxGeo(2.0, 0.04, 0.24, 0, 0.27, 2.12), COL.carbon]);
    // tail: big round lamps, mesh, centre exhausts, diffuser
    P.detail.push([boxGeo(0.9, 0.2, 0.03, 0, 0.66, -2.335), COL.grille], [boxGeo(1.5, 0.1, 0.24, 0, 0.29, -2.2), COL.carbon]);
    for (const x of [-0.68, 0.68]) {
      P.detail.push([cylGeo(0.16, 0.04, x, 0.7, -2.335, 'z', 18), COL.chrome]);
      P.light.push([cylGeo(0.13, 0.05, x, 0.7, -2.34, 'z', 18), COL.red]);
    }
    for (const x of [-0.16, 0.16]) P.detail.push([cylGeo(0.07, 0.2, x, 0.5, -2.28, 'z', 10), COL.chrome], [cylGeo(0.05, 0.21, x, 0.5, -2.28, 'z', 8), COL.grille]);
    for (const s of [-1, 1]) {
      P.detail.push([profileGeo([[-0.45, 0.48], [-0.45, 0.7], [-1.0, 0.76], [-1.0, 0.48]], 0.02, 0, s * 1.005), COL.grille]);
      P.paint.push(boxGeo(0.18, 0.08, 0.14, s * 0.84, 0.9, 0.45));
      P.detail.push([boxGeo(0.06, 0.1, 1.5, s * 0.97, 0.3, 0), COL.carbon]);
    }
  },
  // Pony: tall rally hatch, flared arches, roof rack with light bar, bull bar,
  // snorkel, mud flaps, spare wheel and white rally rims
  rally(P) {
    const W = 1.95, R = 0.47 * WHEEL_SIZE, WZ = 1.3;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.4, x: 0.88, z: WZ, rim: 0xf2efe6, spokes: 6 });
    P.exhaust = [[0.55, 0.44, -2.14]];
    const top = [[1.95, 0.42], [1.98, 0.85], [1.85, 1.0], [1.0, 1.08], [0.65, 1.1], [-1.85, 1.12], [-1.95, 1.05], [-1.95, 0.42]];
    bodyShell(P, top, 0.38, WZ, R + 0.08, R, W - 0.12, 0.06);
    P.paint.push(profileGeo([[0.72, 1.08], [0.22, 1.68], [-1.7, 1.7], [-1.86, 1.6], [-1.88, 1.08]], 1.75, 0.05));
    P.glass.push(profileGeo([[0.56, 1.16], [0.22, 1.58], [-0.35, 1.6], [-0.35, 1.16]], 1.79, 0));
    P.glass.push(profileGeo([[-0.5, 1.16], [-0.5, 1.6], [-1.55, 1.62], [-1.55, 1.16]], 1.79, 0));
    P.glass.push(slabGeo(0.7, 1.12, 0.24, 1.69, 1.58, 0.02, 0.055));
    P.glass.push(boxGeo(1.5, 0.42, 0.02, 0, 1.42, -1.95));
    // chunky arch flares, roof rails, light bar
    for (const s of [-1, 1]) for (const z of [-WZ, WZ]) P.detail.push([archGeo(R + 0.12, 0.07, s * 0.9, R, z), COL.carbon]);
    for (const x of [-0.72, 0.72]) {
      P.detail.push([boxGeo(0.05, 0.05, 1.8, x, 1.82, -0.75), COL.carbon]);
      for (const z of [-1.5, -0.1]) P.detail.push([boxGeo(0.05, 0.1, 0.05, x, 1.77, z), COL.carbon]);
    }
    for (const z of [-1.4, -0.6]) P.detail.push([boxGeo(1.48, 0.04, 0.05, 0, 1.84, z), COL.carbon]);
    P.detail.push([boxGeo(1.5, 0.15, 0.14, 0, 1.9, 0.05), COL.carbon]);
    for (const x of [-0.54, -0.18, 0.18, 0.54]) P.light.push([cylGeo(0.06, 0.03, x, 1.9, 0.13, 'z', 10), COL.lamp]);
    // bull bar and skid plate
    for (const x of [-0.55, 0.55]) P.detail.push([cylGeo(0.04, 0.6, x, 0.68, 2.1, 'y', 8), COL.chrome]);
    P.detail.push([cylGeo(0.04, 1.3, 0, 0.98, 2.1, 'x', 8), COL.chrome], [cylGeo(0.04, 1.3, 0, 0.58, 2.12, 'x', 8), COL.chrome]);
    P.detail.push([boxGeo(1.4, 0.05, 0.6, 0, 0.36, 1.85, 0.25), 0x8d8a95]);
    // grille, round headlights and fog lamps
    P.detail.push([boxGeo(0.8, 0.24, 0.04, 0, 0.82, 2.0), COL.grille]);
    for (const y of [0.76, 0.84, 0.92]) P.detail.push([boxGeo(0.78, 0.02, 0.05, 0, y, 2.01), COL.chrome]);
    for (const x of [-0.62, 0.62]) {
      P.detail.push([cylGeo(0.16, 0.04, x, 0.84, 2.0, 'z', 14), COL.chrome]);
      P.light.push([cylGeo(0.13, 0.05, x, 0.84, 2.005, 'z', 14), COL.lamp]);
      P.light.push([cylGeo(0.07, 0.05, x * 0.66, 0.55, 2.0, 'z', 10), COL.amber]);
    }
    // rear: tall lamps, plate, spare wheel, exhaust
    for (const x of [-0.8, 0.8]) P.light.push([boxGeo(0.16, 0.36, 0.04, x, 1.28, -2.02), COL.red]);
    P.detail.push([boxGeo(0.5, 0.13, 0.03, 0, 0.6, -2.02), COL.plate]);
    P.detail.push([cylGeo(0.34, 0.2, 0, 0.98, -2.1, 'z', 16), COL.rubber], [cylGeo(0.2, 0.22, 0, 0.98, -2.1, 'z', 12), 0xf2efe6]);
    P.detail.push([cylGeo(0.06, 0.25, 0.55, 0.44, -2.0, 'z', 8), COL.chrome]);
    // snorkel, mud flaps, rally roundels, mirrors, side steps
    P.detail.push([cylGeo(0.06, 1.05, 0.99, 1.22, 0.78, 'y', 8), COL.carbon], [boxGeo(0.14, 0.12, 0.2, 0.99, 1.78, 0.82), COL.carbon]);
    for (const s of [-1, 1]) {
      for (const z of [WZ - 0.6, -WZ - 0.6]) P.detail.push([boxGeo(0.4, 0.42, 0.03, s * 0.78, 0.3, z), COL.carbon]);
      P.paint.push(boxGeo(0.22, 0.14, 0.12, s * 0.97, 1.2, 0.62));
      P.detail.push([boxGeo(0.12, 0.05, 1.3, s * 0.95, 0.36, 0), COL.carbon]);
      P.detail.push([boxGeo(0.015, 0.5, 0.012, s * 0.983, 0.75, 0.55), COL.trim], [boxGeo(0.015, 0.5, 0.012, s * 0.983, 0.75, -0.62), COL.trim]);
    }
    P.detail.push([cylGeo(0.012, 0.8, -0.6, 2.05, -1.6, 'y', 4), COL.carbon]);   // antenna
  },
  // Stallion: long, low grand tourer, fastback roof, twin stripes, side gills,
  // full-width tail lamp, quad exhausts, dark multi-spoke rims
  gt(P) {
    const W = 1.92, R = 0.38 * WHEEL_SIZE, WZ = 1.45;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.84, z: WZ, rim: 0x6f6c78, spokes: 7 });
    P.exhaust = [[-0.5, 0.36, -2.41], [-0.33, 0.36, -2.41], [0.33, 0.36, -2.41], [0.5, 0.36, -2.41]];
    const top = [[2.28, 0.4], [2.26, 0.55], [2.0, 0.66], [0.6, 0.8], [0.3, 0.82], [-1.6, 0.84], [-2.15, 0.86], [-2.27, 0.92], [-2.3, 0.7], [-2.26, 0.38]];
    bodyShell(P, top, 0.28, WZ, R + 0.07, R, W - 0.1, 0.05);
    P.paint.push(profileGeo([[0.38, 0.8], [-0.25, 1.18], [-0.9, 1.2], [-1.95, 0.85], [-1.95, 0.8]], 1.44, 0.04));
    P.glass.push(profileGeo([[0.2, 0.88], [-0.24, 1.13], [-0.86, 1.14], [-1.38, 0.9], [-1.38, 0.88]], 1.48, 0));
    P.glass.push(slabGeo(0.36, 0.84, -0.22, 1.2, 1.3, 0.02, 0.045));
    P.glass.push(slabGeo(-0.95, 1.22, -1.75, 0.94, 1.22, 0.02, 0.045));
    // (built-in stripes removed 12-12, Joshua: stripes come from the Garage only)
    // nose: wide grille, thin lamps, lip
    P.detail.push([boxGeo(1.3, 0.14, 0.04, 0, 0.45, 2.33), COL.grille], [boxGeo(1.9, 0.05, 0.3, 0, 0.29, 2.18), COL.carbon]);
    for (const x of [-0.62, 0.62]) {
      P.light.push([slabGeo(2.24, 0.56, 2.02, 0.65, 0.46, 0.02, 0.05, x), COL.lamp]);
      P.detail.push([boxGeo(0.25, 0.08, 0.04, x * 1.15, 0.38, 2.31), COL.grille]);
    }
    // power bulge on the hood
    P.paint.push(slabGeo(1.6, 0.73, 0.7, 0.79, 0.6, 0.05, 0.065));
    // gills behind the front wheels, skirts, mirrors, door lines
    for (const s of [-1, 1]) {
      for (const z of [0.72, 0.82, 0.92]) P.detail.push([boxGeo(0.02, 0.2, 0.04, s * 0.962, 0.58, z), COL.grille]);
      P.detail.push([boxGeo(0.07, 0.14, 1.7, s * 0.96, 0.3, 0), COL.carbon]);
      P.paint.push(boxGeo(0.2, 0.09, 0.15, s * 0.8, 0.92, 0.25));
      P.detail.push([boxGeo(0.012, 0.36, 0.012, s * 0.963, 0.62, 0.3), COL.trim], [boxGeo(0.012, 0.36, 0.012, s * 0.963, 0.64, -0.95), COL.trim]);
      P.detail.push([boxGeo(0.015, 0.03, 0.12, s * 0.965, 0.76, -0.6), COL.chrome]);
    }
    // rear: full-width lamp, plate, diffuser, quad exhausts
    P.detail.push([boxGeo(1.75, 0.14, 0.03, 0, 0.74, -2.355), COL.lens], [boxGeo(0.5, 0.13, 0.03, 0, 0.52, -2.33), COL.plate]);
    P.light.push([boxGeo(1.6, 0.06, 0.04, 0, 0.75, -2.365), COL.red]);
    P.detail.push([boxGeo(1.4, 0.1, 0.25, 0, 0.3, -2.22), COL.carbon]);
    for (const x of [-0.5, -0.33, 0.33, 0.5]) P.detail.push([cylGeo(0.06, 0.2, x, 0.36, -2.3, 'z', 10), COL.chrome], [cylGeo(0.04, 0.21, x, 0.36, -2.3, 'z', 8), COL.grille]);
  }
};
