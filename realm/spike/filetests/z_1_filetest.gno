// PKGPATH: gno.land/r/spike/main

package main

import (
	"chain"
	"testing"

	"gno.land/r/spike"
)

func main(cur realm) {
	// Simulate an intermediate code realm calling Fund with a 1000ugnot
	// origin-send envelope already consumed upstream: Previous is a code
	// realm, not an EOA — Fund must refuse even though OriginSend is set.
	testing.SetOriginSend(chain.Coins{{Denom: "ugnot", Amount: 1000}})
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/attacker/wrapper"))
	spike.Fund(cross(cur))
}

// Error:
// Fund must be called directly by an EOA (maketx call)
