# input-otp: class differences from shadcn input-otp

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only input-otp`.

0 tokens only shadcn writes and 1 tokens only t0 writes, in 1 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/input-otp/input-otp.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## InputOTP (t0 `OTPInput`)

- Only t0: `contents`
