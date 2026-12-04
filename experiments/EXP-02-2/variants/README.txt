Motores do EXP-02-2:
- make.py gera heap-pure, heap-module, heap-mut, hcache, occset e combinações (cópia do snapshot em /home/user/research-local/exp022/eng-<nome>).
- instr.patch gera o motor instrumentado de dup.mjs: copiar packages/game-engine/src do snapshot para exp022/engine-instr/src e aplicar
  `patch -d exp022/engine-instr -p1`... (o patch foi gerado com diff -u a partir de packages/game-engine; aplicar com `cd <cópia de packages/game-engine> && patch -p0 < instr.patch` ajustando os caminhos ../../../exp022/engine-instr/src → src).
- build.mjs empacota: node build.mjs <harness.ts|solo.ts> <saída.bundle.mjs> <motor>/index.ts
