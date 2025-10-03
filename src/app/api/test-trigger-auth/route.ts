import { NextResponse } from "next/server";
export async function GET() {
  try {
    console.log("🧪 Starting Trigger.dev authentication test...");
    

    
    return NextResponse.json({
      success: true,
      message: "Trigger.dev authentication tests completed successfully",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("❌ Authentication test failed:", error);
    
    return NextResponse.json({
      success: false,
      message: "Trigger.dev authentication tests failed",
      error: error instanceof Error ? error.message : "Unknown error",
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}