;; XXH64, one shot
;; https://github.com/Cyan4973/xxHash/blob/dev/doc/xxhash_spec.md
;;
;; Compiled to src/xxhash-wasm-inline/xxh64-base64.ts by scripts/build-wasm.ts,
;; which inlines the functions but keeps the globals: 2 bytes per use instead of
;; 11 for a constant, and the same machine code.
(module
  (memory (export "m") 1)

  (global $P1 i64 (i64.const 0x9E3779B185EBCA87))
  (global $P2 i64 (i64.const 0xC2B2AE3D27D4EB4F))
  (global $P3 i64 (i64.const 0x165667B19E3779F9))
  (global $P4 i64 (i64.const 0x85EBCA77C2B2AE63))
  (global $P5 i64 (i64.const 0x27D4EB2F165667C5))

  ;; rotl(acc + input * P2, 31) * P1
  (func $round (param $acc i64) (param $input i64) (result i64)
    (i64.mul
      (i64.rotl
        (i64.add
          (local.get $acc)
          (i64.mul (local.get $input) (global.get $P2)))
        (i64.const 31))
      (global.get $P1)))

  ;; (hash ^ round(0, acc)) * P1 + P4
  (func $merge (param $hash i64) (param $acc i64) (result i64)
    (i64.add
      (i64.mul
        (i64.xor
          (local.get $hash)
          (call $round (i64.const 0) (local.get $acc)))
        (global.get $P1))
      (global.get $P4)))

  ;; Hash the first `length` bytes of the memory
  (func (export "h")
    (param $length i32) (param $seed i64) (result i64)
    (local $pos i32)
    (local $hash i64)
    ;; Accumulators, the third one is $seed
    (local $a i64)
    (local $b i64)
    (local $d i64)

    (local.set $hash (i64.add (local.get $seed) (global.get $P5)))

    (if (i32.ge_u (local.get $length) (i32.const 32))
      (then
        (local.set $b (i64.add (local.get $seed) (global.get $P2)))
        (local.set $a (i64.add (local.get $b) (global.get $P1)))
        (local.set $d (i64.sub (local.get $seed) (global.get $P1)))

        ;; Stripes of 32 bytes
        (loop $stripes
          (local.set $a
            (call $round (local.get $a) (i64.load (local.get $pos))))
          (local.set $b
            (call $round (local.get $b) (i64.load offset=8 (local.get $pos))))
          (local.set $seed
            (call $round (local.get $seed) (i64.load offset=16 (local.get $pos))))
          (local.set $d
            (call $round (local.get $d) (i64.load offset=24 (local.get $pos))))
          (local.set $pos (i32.add (local.get $pos) (i32.const 32)))
          (br_if $stripes
            (i32.le_u
              (i32.add (local.get $pos) (i32.const 32))
              (local.get $length))))

        ;; Converge, then merge the accumulators
        (local.set $hash
          (i64.add
            (i64.add
              (i64.rotl (local.get $a) (i64.const 1))
              (i64.rotl (local.get $b) (i64.const 7)))
            (i64.add
              (i64.rotl (local.get $seed) (i64.const 12))
              (i64.rotl (local.get $d) (i64.const 18)))))
        (local.set $hash (call $merge (local.get $hash) (local.get $a)))
        (local.set $hash (call $merge (local.get $hash) (local.get $b)))
        (local.set $hash (call $merge (local.get $hash) (local.get $seed)))
        (local.set $hash (call $merge (local.get $hash) (local.get $d)))))

    (local.set $hash
      (i64.add (local.get $hash) (i64.extend_i32_u (local.get $length))))

    ;; Remaining bytes, by 8, 4 then 1
    (if (i32.and (local.get $length) (i32.const 24))
      (then
        (loop $by8
          (local.set $hash
            (i64.add
              (i64.mul
                (i64.rotl
                  (i64.xor
                    (local.get $hash)
                    (call $round (i64.const 0) (i64.load (local.get $pos))))
                  (i64.const 27))
                (global.get $P1))
              (global.get $P4)))
          (local.set $pos (i32.add (local.get $pos) (i32.const 8)))
          (br_if $by8
            (i32.le_u
              (i32.add (local.get $pos) (i32.const 8))
              (local.get $length))))))

    (if (i32.and (local.get $length) (i32.const 4))
      (then
        (local.set $hash
          (i64.add
            (i64.mul
              (i64.rotl
                (i64.xor
                  (local.get $hash)
                  (i64.mul
                    (i64.load32_u (local.get $pos))
                    (global.get $P1)))
                (i64.const 23))
              (global.get $P2))
            (global.get $P3)))
        (local.set $pos (i32.add (local.get $pos) (i32.const 4)))))

    (if (i32.and (local.get $length) (i32.const 3))
      (then
        (loop $by1
          (local.set $hash
            (i64.mul
              (i64.rotl
                (i64.xor
                  (local.get $hash)
                  (i64.mul (i64.load8_u (local.get $pos)) (global.get $P5)))
                (i64.const 11))
              (global.get $P1)))
          (local.set $pos (i32.add (local.get $pos) (i32.const 1)))
          (br_if $by1 (i32.lt_u (local.get $pos) (local.get $length))))))

    ;; Avalanche
    (local.set $hash
      (i64.mul
        (i64.xor
          (local.get $hash)
          (i64.shr_u (local.get $hash) (i64.const 33)))
        (global.get $P2)))
    (local.set $hash
      (i64.mul
        (i64.xor
          (local.get $hash)
          (i64.shr_u (local.get $hash) (i64.const 29)))
        (global.get $P3)))
    (i64.xor
      (local.get $hash)
      (i64.shr_u (local.get $hash) (i64.const 32)))))
