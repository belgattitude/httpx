;; rapidhash V1, one shot
;; https://github.com/Nicoshev/rapidhash/blob/rapidhash_v1.0/rapidhash.h
;;
;; Based on rapidhash, Copyright (C) 2024 Nicolas De Carli, BSD 2-Clause License,
;; itself based on wyhash, by Wang Yi
;;
;; Compiled to src/rapidhash/rapidhash-v1-base64.ts by scripts/build-wasm.ts,
;; which inlines the small functions but keeps the globals: 2 bytes per use
;; instead of 11 for a constant, and the same machine code.
(module
  (memory (export "m") 1)

  ;; The default secret
  (global $S0 i64 (i64.const 0x2d358dccaa6c78a5))
  (global $S1 i64 (i64.const 0x8bb84b93962eacc9))
  (global $S2 i64 (i64.const 0x4b33a62ed433d4a3))

  ;; High 64 bits of the 128-bit product, from 4 products of 32 bits
  (func $high (param $a i64) (param $b i64) (result i64)
    (local $ah i64)
    (local $bh i64)
    (local $t i64)
    (local.set $ah (i64.shr_u (local.get $a) (i64.const 32)))
    (local.set $bh (i64.shr_u (local.get $b) (i64.const 32)))
    (local.set $a (i64.and (local.get $a) (i64.const 0xffffffff)))
    (local.set $b (i64.and (local.get $b) (i64.const 0xffffffff)))
    ;; ah * b + (a * b >> 32): can't overflow
    (local.set $t
      (i64.add
        (i64.mul (local.get $ah) (local.get $b))
        (i64.shr_u (i64.mul (local.get $a) (local.get $b)) (i64.const 32))))
    (i64.add
      (i64.add
        (i64.mul (local.get $ah) (local.get $bh))
        (i64.shr_u (local.get $t) (i64.const 32)))
      ;; a * bh + low 32 bits of t: can't overflow
      (i64.shr_u
        (i64.add
          (i64.mul (local.get $a) (local.get $bh))
          (i64.and (local.get $t) (i64.const 0xffffffff)))
        (i64.const 32))))

  ;; Multiply, then xor both halves of the 128-bit product
  (func $mix (param $a i64) (param $b i64) (result i64)
    (i64.xor
      (i64.mul (local.get $a) (local.get $b))
      (call $high (local.get $a) (local.get $b))))

  ;; mix(read64(pos) ^ secret, read64(pos + 8) ^ seed)
  (func $round
    (param $pos i32) (param $secret i64) (param $seed i64) (result i64)
    (call $mix
      (i64.xor (i64.load (local.get $pos)) (local.get $secret))
      (i64.xor (i64.load offset=8 (local.get $pos)) (local.get $seed))))

  ;; read32(high) << 32 | read32(low)
  (func $read32x2 (param $high i32) (param $low i32) (result i64)
    (i64.or
      (i64.shl (i64.load32_u (local.get $high)) (i64.const 32))
      (i64.load32_u (local.get $low))))

  ;; Hash the first `length` bytes of the memory
  (func (export "h")
    (param $length i32) (param $seed i64) (result i64)
    (local $pos i32)
    ;; Bytes left
    (local $left i32)
    (local $last i32)
    (local $delta i32)
    (local $a i64)
    (local $b i64)
    (local $see1 i64)
    (local $see2 i64)

    (local.set $seed
      (i64.xor
        (i64.xor
          (local.get $seed)
          (call $mix
            (i64.xor (local.get $seed) (global.get $S0))
            (global.get $S1)))
        (i64.extend_i32_u (local.get $length))))

    (if (i32.le_u (local.get $length) (i32.const 16))
      (then
        (if (i32.ge_u (local.get $length) (i32.const 4))
          (then
            (local.set $last (i32.sub (local.get $length) (i32.const 4)))
            ;; 4 from 8 bytes, else 0
            (local.set $delta
              (i32.shr_u
                (i32.and (local.get $length) (i32.const 24))
                (i32.shr_u (local.get $length) (i32.const 3))))
            (local.set $a
              (call $read32x2 (i32.const 0) (local.get $last)))
            (local.set $b
              (call $read32x2
                (local.get $delta)
                (i32.sub (local.get $last) (local.get $delta)))))
          (else
            (if (local.get $length)
              (then
                ;; First, middle and last bytes
                (local.set $a
                  (i64.or
                    (i64.or
                      (i64.shl (i64.load8_u (i32.const 0)) (i64.const 56))
                      (i64.shl
                        (i64.load8_u
                          (i32.shr_u (local.get $length) (i32.const 1)))
                        (i64.const 32)))
                    (i64.load8_u
                      (i32.sub (local.get $length) (i32.const 1))))))))))
      (else
        (local.set $left (local.get $length))
        (if (i32.gt_u (local.get $length) (i32.const 48))
          (then
            (local.set $see1 (local.get $seed))
            (local.set $see2 (local.get $seed))
            ;; Stripes of 48 bytes
            (loop $stripes
              (local.set $seed
                (call $round
                  (local.get $pos) (global.get $S0) (local.get $seed)))
              (local.set $see1
                (call $round
                  (i32.add (local.get $pos) (i32.const 16))
                  (global.get $S1)
                  (local.get $see1)))
              (local.set $see2
                (call $round
                  (i32.add (local.get $pos) (i32.const 32))
                  (global.get $S2)
                  (local.get $see2)))
              (local.set $pos (i32.add (local.get $pos) (i32.const 48)))
              (local.set $left (i32.sub (local.get $left) (i32.const 48)))
              (br_if $stripes (i32.ge_u (local.get $left) (i32.const 48))))
            (local.set $seed
              (i64.xor
                (local.get $seed)
                (i64.xor (local.get $see1) (local.get $see2))))))
        (if (i32.gt_u (local.get $left) (i32.const 16))
          (then
            (local.set $seed
              (call $round
                (local.get $pos)
                (global.get $S2)
                (i64.xor (local.get $seed) (global.get $S1))))
            (if (i32.gt_u (local.get $left) (i32.const 32))
              (then
                (local.set $seed
                  (call $round
                    (i32.add (local.get $pos) (i32.const 16))
                    (global.get $S2)
                    (local.get $seed)))))))
        ;; The last 16 bytes
        (local.set $last (i32.sub (local.get $length) (i32.const 16)))
        (local.set $a (i64.load (local.get $last)))
        (local.set $b (i64.load offset=8 (local.get $last)))))

    (local.set $a (i64.xor (local.get $a) (global.get $S1)))
    (local.set $b (i64.xor (local.get $b) (local.get $seed)))
    (call $mix
      (i64.xor
        (i64.xor
          (i64.mul (local.get $a) (local.get $b))
          (global.get $S0))
        (i64.extend_i32_u (local.get $length)))
      (i64.xor
        (call $high (local.get $a) (local.get $b))
        (global.get $S1)))))
