# Modela los monumentos de la isla en Blender y les hornea sombra de contacto (AO) en
# los vértices: así las esquinas y uniones se ven asentadas sin texturas ni costo por
# frame. Lo corre scripts/monumentos.mjs, que luego comprime el resultado.
#
#   python monumentos.py <carpeta con House.glb y Fountain.obj> <salida.glb>
#
# Medidas en las coordenadas del sitio (three.js): x derecha, y arriba, z hacia quien
# mira. Cada pieza se ubica por el centro de su base, igual que en src/world/kit.js.
import math
import random
import sys

import bpy  # antes que bmesh: es quien lo hace disponible
import bmesh
from mathutils import Matrix, Vector

SRC, OUT = sys.argv[-2], sys.argv[-1]
random.seed(7)

# Misma paleta que src/world/palette.js
P = dict(leaf='#7fae52', leafDark='#3f6f3c', trunk='#8b6448', wood='#b98a5c', stone='#b4aca0',
         path='#dccfb4', cream='#f3e9d8', roof='#c9634a', ink='#333b47', water='#6fb7cf')
WOOD2 = '#c69a6c'
AO_DARK = 0.55  # cuánto queda del color en lo más escondido
AO_DIST = 0.9
TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def linear(color):
    out = []
    for i in (1, 3, 5):
        c = int(color[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def euler(rot):
    # Orden XYZ de three.js: Rx · Ry · Rz
    x, y, z = rot
    return Matrix.Rotation(x, 4, 'X') @ Matrix.Rotation(y, 4, 'Y') @ Matrix.Rotation(z, 4, 'Z')


class Model:
    def __init__(self, name, cut=0.95):
        self.name, self.cut = name, cut
        self.verts, self.faces, self.colors = [], [], []

    def add(self, bm, color, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), bevel=0.0):
        bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*scale, 1)), verts=bm.verts)
        if bevel >= 0.012:  # más chico no se nota a la distancia de la cámara
            edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.6]
            bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, affect='EDGES', clamp_overlap=True)
        # Caras grandes en tramos, para que la sombra tenga dónde apoyarse.
        for _ in range(3):
            long = [e for e in bm.edges if e.calc_length() > self.cut]
            if not long:
                break
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        m = Matrix.Translation(at) @ (rot if isinstance(rot, Matrix) else euler(rot))
        base = len(self.verts)
        bm.verts.index_update()
        self.verts += [TO_BLENDER @ (m @ v.co) for v in bm.verts]
        c = linear(color)
        for f in bm.faces:
            self.faces.append([base + v.index for v in f.verts])
            self.colors.append(c)
        bm.free()
        return self

    def box(self, w, h, d, color, at, rot=(0, 0, 0), bevel=0.02, taper=1.0):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            k = taper if v.co.y > 0 else 1
            v.co = Vector((v.co.x * w * k, (v.co.y + 0.5) * h, v.co.z * d * k))
        return self.add(bm, color, at, rot, bevel=min(bevel, w * 0.3, h * 0.3, d * 0.3))

    def cyl(self, top, bottom, h, sides, color, at, rot=(0, 0, 0), bevel=0.0):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=bottom, radius2=top, depth=h)
        for v in bm.verts:  # el eje del cono va de z a y
            x, y, z = v.co
            v.co = Vector((x, z + h / 2, -y))
        return self.add(bm, color, at, rot, bevel=bevel)

    def ball(self, r, color, at, scale=(1, 1, 1), rot=(0, 0, 0), detail=2):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=r)
        return self.add(bm, color, at, rot, scale)

    def beam(self, a, b, t, color):
        # Listón de sección t entre dos puntos.
        a, b = Vector(a), Vector(b)
        d = b - a
        q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        return self.box(t, d.length, t, color, a, q, bevel=0)

    def object(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([v[:] for v in self.verts], [], self.faces)
        attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        i = 0
        for f, c in zip(me.polygons, self.colors):
            for _ in f.loop_indices:
                attr.data[i].color = (*c, 1)
                i += 1
        return link(me, self.name)


def link(me, name):
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


# ── Proyectos: escritorio ───────────────────────────────────────────────────
def desk():
    k = Model('Escritorio')
    for i in range(4):  # cubierta de tablas
        k.box(3.7, 0.12, 0.395, P['wood'] if i % 2 else '#c0916a', (0, 0.95, -0.6 + i * 0.4), bevel=0.018)
    for x in (-1.65, 1.65):
        for z in (-0.6, 0.6):
            k.box(0.16, 0.95, 0.16, P['trunk'], (x, 0, z), bevel=0.02)
        k.box(0.08, 0.1, 1.1, P['trunk'], (x, 0.2, 0))
    k.box(3.2, 0.12, 0.08, P['trunk'], (0, 0.8, -0.62))
    k.box(3.2, 0.12, 0.08, P['trunk'], (0, 0.8, 0.62))
    # Cajonera
    k.box(0.86, 0.68, 1.12, P['cream'], (1.08, 0.24, 0), bevel=0.03)
    for y in (0.29, 0.5, 0.71):
        k.box(0.74, 0.17, 0.04, '#e4d7c0', (1.08, y, 0.57), bevel=0.012)
        k.box(0.2, 0.035, 0.05, P['ink'], (1.08, y + 0.07, 0.6), bevel=0.01)
    # Monitor
    k.cyl(0.34, 0.38, 0.05, 14, P['ink'], (0.5, 1.07, -0.35), bevel=0.015)
    k.box(0.16, 0.4, 0.09, P['ink'], (0.5, 1.1, -0.42))
    k.box(2.5, 1.62, 0.1, P['ink'], (0.5, 1.3, -0.35), bevel=0.035)
    k.box(1.5, 0.9, 0.08, '#2a313b', (0.5, 1.66, -0.43), bevel=0.03)
    # Teclado, mouse y alfombrilla
    k.box(1.7, 0.012, 0.56, '#3f4856', (0.62, 1.07, 0.42), bevel=0)
    k.box(1.05, 0.045, 0.34, P['cream'], (0.4, 1.08, 0.42), bevel=0.012)
    for r in range(3):
        for c in range(9):
            k.box(0.088, 0.025, 0.075, '#ffffff' if (r, c) != (0, 8) else P['roof'],
                  (-0.02 + c * 0.105, 1.122, 0.32 + r * 0.1), bevel=0)
    k.ball(0.1, P['cream'], (1.2, 1.09, 0.42), (0.8, 0.55, 1.2))
    # Taza con café
    k.cyl(0.11, 0.095, 0.21, 12, P['roof'], (1.6, 1.07, 0.1), bevel=0.012)
    k.cyl(0.088, 0.088, 0.012, 12, '#4a3022', (1.6, 1.275, 0.1))
    k.box(0.03, 0.12, 0.05, P['roof'], (1.73, 1.115, 0.1), bevel=0.01)
    # Libros y planta
    for i, (c, w) in enumerate((('#4a7fb5', 0.5), (P['cream'], 0.46), (P['leafDark'], 0.42))):
        k.box(w, 0.075, 0.32, c, (-1.3, 1.07 + i * 0.077, -0.5), (0, 0.12 * i, 0), bevel=0.01)
    k.cyl(0.12, 0.085, 0.17, 9, P['roof'], (-1.3, 1.3, -0.5), bevel=0.012)
    for i in range(7):
        a = i * 0.9
        k.ball(0.1, P['leaf'] if i % 2 else P['leafDark'],
               (-1.3 + math.sin(a) * 0.1, 1.56 + (i % 3) * 0.06, -0.5 + math.cos(a) * 0.1), (0.45, 1.5, 0.3), (0.5 * math.cos(a), a, -0.5 * math.sin(a)), 1)
    # Una palta partida, porque esto es Quillota
    k.ball(0.13, P['leafDark'], (-0.42, 1.12, 0.52), (1, 0.6, 1.35))
    k.ball(0.105, '#dfe39a', (-0.42, 1.165, 0.52), (1, 0.4, 1.35))
    k.ball(0.05, P['trunk'], (-0.42, 1.2, 0.57), detail=1)
    # Notebook: mismas medidas que LAPTOP en Monuments.jsx
    turn, tilt, at = 0.4, -0.28, Vector((-1.12, 1.07, 0.28))
    ry = Matrix.Rotation(turn, 4, 'Y')
    put = lambda x, y, z: ry @ Vector((x, y, z)) + at
    k.box(1.1, 0.05, 0.74, P['stone'], put(0, 0, 0), ry, bevel=0.015)
    k.box(0.94, 0.02, 0.34, P['ink'], put(0, 0.045, -0.08), ry, bevel=0)
    k.box(0.3, 0.008, 0.18, '#a29a8e', put(0, 0.05, 0.22), ry, bevel=0)
    k.box(1.1, 0.72, 0.05, P['ink'], put(0, 0.04, -0.36), ry @ Matrix.Rotation(tilt, 4, 'X'), bevel=0.015)
    # Mástil de la bandera
    k.cyl(0.035, 0.05, 3.7, 8, P['trunk'], (-1.62, 0, -0.95))
    k.ball(0.07, '#d9a441', (-1.62, 3.74, -0.95), detail=1)
    return k


# ── Stack: taller con grúa ──────────────────────────────────────────────────
MOD = (2.1, 0.56, 1.35)
DECK = 0.16
HOOK_X = 0.25
ARM_Y = 3.95
MAST = (-1.3, -0.55)
LAYERS = ['#4f7a43', P['cream'], '#7fae52', '#b9cf8f']


def lattice(k, a, b, half, step, color, bar=0.045):
    # Viga reticulada: cuatro largueros y diagonales.
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    side = axis.cross(Vector((0, 1, 0)))
    side = Vector((1, 0, 0)) if side.length < 0.1 else side.normalized()
    up = side.cross(axis).normalized()
    n = max(1, round((b - a).length / step))
    corners = [side * half + up * half, side * -half + up * half, side * -half - up * half, side * half - up * half]
    for c in corners:
        k.beam(a + c, b + c, bar * 1.25, color)
    for i in range(n):
        p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n)
        for j in range(4):
            c0, c1 = corners[j], corners[(j + 1) % 4]
            k.beam(p + (c0 if i % 2 else c1), q + (c1 if i % 2 else c0), bar * 0.8, color)
            k.beam(q + c0, q + c1, bar * 0.8, color)


def workshop():
    k = Model('Taller')
    for i in range(7):  # tarima
        k.box(3.3, DECK, 0.335, P['wood'] if i % 2 else WOOD2, (0, 0, -1.05 + i * 0.35), bevel=0.015)
    for i, bg in enumerate(LAYERS):
        y = DECK + i * (MOD[1] + 0.05)
        x = HOOK_X + (0, 0.05, -0.04, 0.03)[i]
        k.box(*MOD, bg, (x, y, 0), bevel=0.045)
        k.box(MOD[0] - 0.16, 0.05, MOD[2] - 0.16, P['ink'], (x, y + MOD[1], 0), bevel=0)
        for s in (-1, 1):  # cantoneras y conectores
            for z in (-0.45, 0.45):
                k.box(0.05, 0.16, 0.2, P['ink'], (x + s * (MOD[0] / 2 + 0.01), y + 0.2, z), bevel=0.01)
            k.box(0.12, 0.46, 0.05, P['ink'], (x + s * 0.99, y + 0.05, MOD[2] / 2), bevel=0.01)
    # Grúa: base y mástil reticulado
    k.box(0.75, 0.34, 0.75, P['stone'], (MAST[0], 0, MAST[1]), bevel=0.05, taper=0.86)
    lattice(k, (MAST[0], 0.3, MAST[1]), (MAST[0], ARM_Y - 0.1, MAST[1]), 0.1, 0.42, P['roof'])
    # Caja de repuestos con listones
    r = (0, 0.3, 0)
    k.box(0.5, 0.3, 0.5, P['wood'], (-1.2, DECK, 0.78), r)
    for s in (-1, 1):
        off = Matrix.Rotation(0.3, 4, 'Y') @ Vector((0, 0, s * 0.255))
        for y in (0.03, 0.2):
            k.box(0.54, 0.08, 0.03, WOOD2, (-1.2 + off.x, DECK + y, 0.78 + off.z), r, bevel=0.008)
    k.box(0.2, 0.2, 0.2, '#b9cf8f', (-1.28, DECK + 0.3, 0.74), (0, 0.7, 0))
    k.box(0.16, 0.16, 0.16, '#4a7fb5', (-1.06, DECK + 0.3, 0.84), (0, 0.2, 0))
    # Cono de seguridad
    k.box(0.3, 0.035, 0.3, P['roof'], (1.5, DECK, 0.98))
    k.cyl(0.035, 0.12, 0.34, 10, P['roof'], (1.5, DECK + 0.03, 0.98))
    k.cyl(0.075, 0.095, 0.08, 10, P['cream'], (1.5, DECK + 0.15, 0.98))
    return k


def arm():
    # Brazo de la grúa, respecto al mástil (que gira en el sitio).
    k = Model('Brazo')
    d = Vector((HOOK_X - MAST[0], 0, -MAST[1])).normalized()
    lattice(k, d * -0.55 + Vector((0, ARM_Y + 0.06, 0)), d * 2.05 + Vector((0, ARM_Y + 0.06, 0)), 0.085, 0.36, P['roof'])
    turn = (0, math.atan2(-d.z, d.x), 0)
    k.box(0.4, 0.36, 0.38, P['stone'], d * -0.5 + Vector((0, ARM_Y - 0.2, 0)), turn, bevel=0.04)
    k.box(0.36, 0.12, 0.36, P['ink'], (0, ARM_Y - 0.12, 0), bevel=0.02)
    k.box(0.16, 0.1, 0.24, P['ink'], d * (Vector((HOOK_X - MAST[0], 0, -MAST[1])).length) + Vector((0, ARM_Y - 0.06, 0)), turn, bevel=0.015)
    # Tirantes hasta la punta
    top = Vector((0, ARM_Y + 0.75, 0))
    k.box(0.09, 0.72, 0.09, P['roof'], (0, ARM_Y + 0.05, 0))
    k.beam(top, d * 1.7 + Vector((0, ARM_Y + 0.15, 0)), 0.028, P['ink'])
    k.beam(top, d * -0.5 + Vector((0, ARM_Y + 0.15, 0)), 0.028, P['ink'])
    return k


def hung():
    k = Model('Modulo')
    k.box(1.5, 0.46, 1.0, P['ink'], (0, 0, 0), bevel=0.045)
    for x in (-0.55, 0.55):
        k.box(0.1, 0.06, 1.04, P['stone'], (x, 0.44, 0), bevel=0.01)
        k.beam((x, 0.5, 0), (0, 0.8, 0), 0.025, P['stone'])
    k.ball(0.07, P['stone'], (0, 0.8, 0), detail=1)
    return k


# ── Experiencia: torre de cinco pisos, y el siguiente en obra ───────────────
FLOOR = 0.86


def tower():
    k = Model('Torre')
    k.box(2.7, 0.18, 2.7, P['stone'], (0, 0, 0), bevel=0.04)
    k.box(1.2, 0.09, 0.42, P['stone'], (0, 0, 1.48), bevel=0.02)
    y = 0.18
    for i in range(5):
        w = 2.15 - i * 0.17
        wall = P['cream'] if i % 2 == 0 else '#d9cdb9'
        k.box(w, FLOOR - 0.1, w, wall, (0, y, 0), bevel=0.02)
        k.box(w + 0.2, 0.1, w + 0.2, P['stone'], (0, y + FLOOR - 0.1, 0), bevel=0.03)
        for sx in (-1, 1):  # pilares de esquina
            for sz in (-1, 1):
                k.box(0.13, FLOOR - 0.1, 0.13, P['stone'], (sx * w / 2, y, sz * w / 2), bevel=0.02)
        face = w / 2
        k.box(w * 0.86 + 0.07, 0.31, 0.05, P['ink'], (0, y + 0.465, face - 0.015), bevel=0.012)  # marco del rótulo
        # Marcos y alféizares, en los mismos puntos que las ventanas de Monuments.jsx
        fx = (-0.7, 0.7) if i == 0 else (-w * 0.27, w * 0.27)
        for x in fx:
            frame(k, (x, y + 0.27, face), 0.28, 0.34, 0)
        for s in (-1, 1):
            for z in (-w * 0.25, w * 0.25):
                frame(k, (s * face, y + 0.38, z), 0.28, 0.4, s)
        if i == 0:
            k.box(0.6, 0.45, 0.07, P['stone'], (0, y, w / 2), bevel=0.02)
            k.box(0.44, 0.4, 0.1, P['trunk'], (0, y, w / 2 + 0.01), bevel=0.015)
            k.ball(0.025, '#d9a441', (0.14, y + 0.19, w / 2 + 0.075), detail=1)
            for x in (-0.98, 0.98):  # maceteros
                k.cyl(0.16, 0.12, 0.2, 9, P['roof'], (x, 0.18, 1.22), bevel=0.012)
                k.ball(0.19, P['leafDark'], (x, 0.5, 1.22), (1, 1.05, 1))
        y += FLOOR
    # Lo que viene: andamio y muros a medio levantar
    t = 0.66
    for x in (-t, t):
        for z in (-t, t):
            k.box(0.06, 1.0, 0.06, P['wood'], (x, y, z), bevel=0)
    for h in (0.5, 0.92):
        for z in (-t, t):
            k.box(t * 2 + 0.22, 0.05, 0.05, P['wood'], (0, y + h, z), bevel=0)
        for x in (-t, t):
            k.box(0.05, 0.05, t * 2 + 0.22, P['wood'], (x, y + h, 0), bevel=0)
    for z in (0.3, 0.5):
        k.box(t * 2 + 0.1, 0.035, 0.18, WOOD2, (0, y + 0.55, z), bevel=0.008)
    k.beam((-t, y, t), (t, y + 0.5, t), 0.04, P['wood'])
    for r in range(4):  # hiladas de ladrillos
        for b in range(5 - (r > 1) * (r - 1)):
            k.box(0.17, 0.075, 0.12, P['roof'] if (r + b) % 3 else '#d98069', (-0.42 + b * 0.18 + (r % 2) * 0.05, y + r * 0.08, -0.42), bevel=0)
    for r in range(5):
        for b in range(3 - (r > 2)):
            k.box(0.12, 0.075, 0.17, P['roof'] if (r + b) % 3 else '#d98069', (-0.48, y + r * 0.08, -0.22 + b * 0.18), bevel=0)
    k.cyl(0.1, 0.075, 0.13, 9, P['stone'], (0.3, y, 0.05), bevel=0.01)
    return k


def frame(k, at, w, h, s):
    # Marco alrededor de una ventana; s = 0 al frente, ±1 a los costados.
    x, y, z = at
    t, d = 0.045, 0.07
    rot = (0, s * math.pi / 2, 0)
    out = Vector((s, 0, 0)) if s else Vector((0, 0, 1))
    along = Vector((0, 0, 1)) if s else Vector((1, 0, 0))
    c = Vector((x, y, z)) + out * 0.012
    k.box(w + t * 2 + 0.06, 0.05, d + 0.06, P['stone'], c - Vector((0, h / 2 + 0.05, 0)), rot, bevel=0)
    k.box(w + t * 2, t, d, P['stone'], c + Vector((0, h / 2, 0)), rot, bevel=0)
    for e in (-1, 1):
        k.box(t, h, d, P['stone'], c + along * (e * (w + t) / 2) - Vector((0, h / 2, 0)), rot, bevel=0)


# ── Kiosco de paltas ────────────────────────────────────────────────────────
def kiosk():
    k = Model('Kiosco')
    for i in range(5):
        k.box(2.5, 0.08, 0.31, P['wood'] if i % 2 else WOOD2, (0, 0, -0.62 + i * 0.32), bevel=0.012)
    # Mesón: tablas verticales y cubierta
    for i in range(8):
        k.box(0.245, 0.78, 0.07, P['cream'] if i % 2 else '#7fae52', (-0.875 + i * 0.25, 0.08, 0.42), bevel=0.014)
    for x in (-0.98, 0.98):
        k.box(0.07, 0.78, 0.7, P['cream'], (x, 0.08, 0.07), bevel=0.014)
    k.box(2.3, 0.09, 0.98, P['wood'], (0, 0.86, 0.14), bevel=0.025)
    for x in (-1.05, 1.05):
        k.box(0.1, 2.25, 0.1, P['trunk'], (x, 0.05, 0.5), bevel=0.018)
        k.box(0.1, 2.6, 0.1, P['trunk'], (x, 0.05, -0.55), bevel=0.018)
    # Toldo a rayas con faldón
    tilt = 0.29
    r = Matrix.Rotation(tilt, 4, 'X')
    for i in range(9):
        c = P['roof'] if i % 2 == 0 else P['cream']
        x = -1.2 + i * 0.3
        k.box(0.3, 0.05, 1.62, c, (x, 2.42, 0.06), r, bevel=0.01)
        edge = Vector((x, 2.42, 0.06)) + r.to_3x3() @ Vector((0, 0, 0.8))
        k.box(0.3, 0.17, 0.035, c, edge - Vector((0, 0.14, 0)), bevel=0.01)
        k.cyl(0.146, 0.146, 0.025, 10, c, edge - Vector((0, 0.14, 0.0125)), (math.pi / 2, 0, 0))
    # Letrero (el texto lo pone el sitio)
    k.box(1.7, 0.44, 0.08, P['ink'], (0, 2.72, 0.02), bevel=0.03)
    for x in (-0.6, 0.6):
        k.box(0.06, 0.4, 0.06, P['trunk'], (x, 2.45, 0.0), bevel=0)
    # Cajón del mesón, donde aparecen las paltas encontradas
    k.box(1.36, 0.03, 0.56, WOOD2, (-0.32, 0.95, 0.2), bevel=0)
    for z in (-0.09, 0.49):
        k.box(1.42, 0.13, 0.035, P['wood'], (-0.32, 0.95, z), bevel=0.01)
    for x in (-1.02, 0.38):
        k.box(0.035, 0.13, 0.56, P['wood'], (x, 0.95, 0.2), bevel=0.01)
    # Pesa
    k.box(0.34, 0.12, 0.3, P['stone'], (0.76, 0.95, 0.2), bevel=0.025)
    k.box(0.4, 0.03, 0.34, P['ink'], (0.76, 1.11, 0.2), bevel=0.01)
    k.cyl(0.03, 0.03, 0.05, 6, P['stone'], (0.76, 1.07, 0.2))
    k.box(0.18, 0.08, 0.02, P['cream'], (0.76, 0.97, 0.355), bevel=0)
    # Cajones llenos a un costado
    for n, (x, z, ry) in enumerate(((1.62, 0.35, 0.25), (1.58, -0.4, -0.1))):
        base = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(ry, 4, 'Y')
        rot = Matrix.Rotation(ry, 4, 'Y')
        for s in (-1, 1):
            for h in (0.03, 0.18):
                k.box(0.62, 0.11, 0.03, P['wood'], base @ Vector((0, h, s * 0.22)), rot, bevel=0.008)
                k.box(0.03, 0.11, 0.44, WOOD2, base @ Vector((s * 0.3, h, 0)), rot, bevel=0.008)
        k.box(0.58, 0.12, 0.42, P['trunk'], base @ Vector((0, 0.08, 0)), rot, bevel=0)
        for i in range(8):
            k.ball(0.095, P['leafDark'] if i % 3 else '#558a45',
                   base @ Vector((-0.2 + (i % 4) * 0.135, 0.25 + 0.02 * (i % 2), -0.1 + (i // 4) * 0.2)),
                   (0.85, 0.85, 1.2), (0, random.random() * 3, 0), 1)
    return k


# ── Modelos descargados: casa y fuente ──────────────────────────────────────
def imported(name, height, colors, center, cut):
    # Une lo recién importado, lo lleva a `height` con la base en 0 y le pone la paleta.
    obs = [o for o in bpy.context.selected_objects if o.type == 'MESH']
    bm = bmesh.new()
    layer = bm.faces.layers.int.new('c')
    names = []
    for o in obs:
        start = len(bm.faces)
        me = o.data.copy()
        me.transform(o.matrix_world)
        bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        for f in bm.faces[start:]:
            m = me.materials[f.material_index].name.split('.')[0].lower() if me.materials else ''
            if m not in names:
                names.append(m)
            f[layer] = names.index(m)
    for o in list(bpy.context.selected_objects):
        bpy.data.objects.remove(o)
    print(name, names)
    co = [v.co for v in bm.verts]
    lo = Vector([min(c[i] for c in co) for i in range(3)])
    hi = Vector([max(c[i] for c in co) for i in range(3)])
    s = height / (hi.z - lo.z)
    mid = (lo + hi) / 2 if center else Vector()
    for v in bm.verts:
        v.co = Vector(((v.co.x - mid.x) * s, (v.co.y - mid.y) * s, (v.co.z - lo.z) * s))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    for _ in range(2):
        long = [e for e in bm.edges if e.calc_length() > cut]
        if long:
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1)
    me = bpy.data.meshes.new(name)
    table = [linear(colors.get(n, colors[''])) for n in names]
    face_colors = [table[f[layer]] for f in bm.faces]
    bm.to_mesh(me)
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for f, c in zip(me.polygons, face_colors):
        for li in f.loop_indices:
            attr.data[li].color = (*c, 1)
    me.materials.clear()
    return link(me, name)


# ── Horneado ────────────────────────────────────────────────────────────────
def bake(o, ground=True):
    for other in bpy.context.scene.objects:
        other.hide_render = other is not o
    floor = None
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=12)
        floor = bpy.context.object
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if not o.data.materials:
        o.data.materials.append(MAT)
    ao = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'CORNER')
    o.data.color_attributes.active_color = ao
    bpy.ops.object.bake(type='AO')
    col, ao = o.data.color_attributes['Col'], o.data.color_attributes['AO']
    for c, a in zip(col.data, ao.data):
        k = AO_DARK + (1 - AO_DARK) * min(a.color[0], 1) ** 0.85
        c.color = (c.color[0] * k, c.color[1] * k, c.color[2] * k, 1)
    o.data.color_attributes.remove(ao)
    o.data.color_attributes.active_color = o.data.color_attributes['Col']
    if floor:
        bpy.data.objects.remove(floor)
    o.data.calc_loop_triangles()
    print(f'{o.name}: {len(o.data.loop_triangles)} triángulos')


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 48
scene.render.bake.target = 'VERTEX_COLORS'
scene.world = bpy.data.worlds.new('w')
scene.world.light_settings.distance = AO_DIST
MAT = bpy.data.materials.new('m')

objects = [f().object() for f in (desk, workshop, tower, kiosk)]
hanging = [f().object() for f in (arm, hung)]
bpy.ops.import_scene.gltf(filepath=f'{SRC}/House.glb')
objects.append(imported('Casa', 2.8, {'': P['cream'], 'main': P['roof'], 'walls': P['cream'], 'stone': P['stone'],
                                      'wood': P['trunk'], 'wood_light': P['wood']}, False, 1.4))
bpy.ops.wm.obj_import(filepath=f'{SRC}/Fountain.obj')
objects.append(imported('Fuente', 2.6, {'': P['stone'], '02___default': P['stone'], '03___default': P['cream'],
                                        '_crayfishdiffuse': P['water']}, True, 9))
for o in objects:
    bake(o)
for o in hanging:
    bake(o, ground=False)

bpy.ops.object.select_all(action='DESELECT')
for o in objects + hanging:
    o.hide_render = False
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_format='GLB', export_normals=False,
                          export_texcoords=False, export_materials='NONE', export_vertex_color='ACTIVE',
                          export_all_vertex_colors=False)
