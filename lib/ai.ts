// Stub for the AI client (e.g. Google Gen AI / Gemini or OpenAI)

export interface AnalysisOptions {
  jobDescription: string;
  resumeText: string;
}

export interface AnalysisResponse {
  score: number;
  matchPercentage: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

export const aiClient = {
  analyzeJobFit: async (options: AnalysisOptions): Promise<AnalysisResponse> => {
    // Stub implementation to be filled in with actual LLM API integration later
    console.log("Analyzing job fit for job description and resume...", options);
    
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 800));
    
    return {
      score: 85,
      matchPercentage: 85,
      strengths: [
        "Strong alignment with required technical skills",
        "Relevant experience in similar roles"
      ],
      weaknesses: [
        "Slight gap in specific tool/framework experience"
      ],
      recommendations: [
        "Highlight details of project experiences matching the missing tools",
        "Quantify business impact on previous achievements"
      ]
    };
  }
};
