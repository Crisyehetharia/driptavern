// PKGPATH: gno.land/r/driptavern/main

package main

import (
	"chain"
	"testing"

	"gno.land/r/driptavern"
)

func main(cur realm) {
	// Intermediate code realm calling Fund with an OriginSend envelope
	// already consumed upstream: Previous is a code realm, not an EOA —
	// Fund must refuse even though OriginSend is set (regression test
	// for the effective-gno payment check pair).
	testing.SetOriginSend(chain.Coins{{Denom: "ugnot", Amount: 1000}})
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/attacker/wrapper"))
	driptavern.Fund(cross(cur))
}

// Error:
// Fund must be called directly by an EOA (maketx call)
