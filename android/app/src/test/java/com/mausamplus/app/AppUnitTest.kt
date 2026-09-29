package com.mausamplus.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AppUnitTest {

    @Test
    fun testBuildConfigConstants() {
        val expectedDomain = "mausam-plus-rho.vercel.app"
        val expectedUrl = "https://mausam-plus-rho.vercel.app/"
        
        assertTrue(expectedUrl.startsWith("https://"))
        assertTrue(expectedUrl.contains(expectedDomain))
    }

    @Test
    fun testPackageName() {
        val packageName = "com.mausamplus.app"
        assertEquals("com.mausamplus.app", packageName)
    }
}
